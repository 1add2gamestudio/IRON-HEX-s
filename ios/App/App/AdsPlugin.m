#import "AdsPlugin.h"
#import <ExAdsFramework/ExAdsHeader.h>
#import <ExAdsFramework/ExAdsCallBack.h>

// How long the game waits for an ad callback before giving up and
// continuing. Without this, a missing callback (no fill, user closes a
// rewarded video early, SDK hiccup) would leave the game stuck forever:
// the JS promise would never resolve.
static const NSTimeInterval kAdsShowTimeout = 120.0;   // interstitial / rewarded

@interface AdsPlugin ()
@property (nonatomic, strong, nullable) CAPPluginCall *pendingInterstitialCall;
@property (nonatomic, strong, nullable) CAPPluginCall *pendingRewardedCall;
@property (nonatomic, assign) BOOL callbacksRegistered;
@end

@implementation AdsPlugin

// CAPBridgedPlugin registration (written out instead of the CAP_PLUGIN
// macro, which declares its own @interface/@implementation and clashes
// with the class extension above).
- (NSString *)identifier { return @"AdsPlugin"; }
- (NSString *)jsName { return @"Ads"; }
- (NSArray<CAPPluginMethod *> *)pluginMethods {
    return @[
        [[CAPPluginMethod alloc] initWithName:@"showInterstitial" returnType:CAPPluginReturnPromise],
        [[CAPPluginMethod alloc] initWithName:@"showRewarded" returnType:CAPPluginReturnPromise],
    ];
}

- (void)load {
    [self registerCallbacksOnce];
}

/// NbSDK reports results through block properties on a singleton
/// ([ExAdsCallBack shareCallBack]). There is exactly one slot per event,
/// so we register once and route each event to whichever game call is
/// currently waiting. Only one ad / purchase can be in flight at a time;
/// a second concurrent call resolves immediately as not shown / failed.
- (void)registerCallbacksOnce {
    if (self.callbacksRegistered) return;
    self.callbacksRegistered = YES;

    __weak __typeof(self) weakSelf = self;
    ExAdsCallBack *callback = [ExAdsCallBack shareCallBack];

    callback.onInterstitialClose = ^(int actualAdType) {
        [weakSelf resolveInterstitialShown:YES error:nil];
    };
    callback.onInterstitialShowFail = ^(NSString *msg, int actualAdType) {
        [weakSelf resolveInterstitialShown:NO error:msg ?: @"interstitial_failed"];
    };

    // Reward is granted ONLY on onRewardVideoFinish.
    callback.onRewardVideoFinish = ^(int actualAdType) {
        [weakSelf resolveRewarded:YES error:nil];
    };
    callback.onRewardVideoShowFail = ^(NSString *msg, int actualAdType) {
        [weakSelf resolveRewarded:NO error:msg ?: @"rewarded_failed"];
    };
    // Closed before finishing: no reward, but resolve immediately instead
    // of leaving the game waiting for the timeout. (If Finish already
    // resolved, this is a no-op.)
    callback.onRewardVideoClose = ^(int actualAdType) {
        [weakSelf resolveRewarded:NO error:@"rewarded_closed_early"];
    };

}

#pragma mark - Game-facing methods (called from adsBridge.ts)

- (void)showInterstitial:(CAPPluginCall *)call {
    dispatch_async(dispatch_get_main_queue(), ^{
        if (self.pendingInterstitialCall != nil) {
            [call resolve:@{@"shown": @NO, @"error": @"interstitial_already_in_flight"}];
            return;
        }
        self.pendingInterstitialCall = call;
        [self armTimeoutForInterstitialCall:call];
        [[ExAdsHeader shareHeader] ExAdsShowInterstitial];
    });
}

- (void)showRewarded:(CAPPluginCall *)call {
    dispatch_async(dispatch_get_main_queue(), ^{
        if (self.pendingRewardedCall != nil) {
            [call resolve:@{@"rewarded": @NO, @"error": @"rewarded_already_in_flight"}];
            return;
        }
        self.pendingRewardedCall = call;
        [self armTimeoutForRewardedCall:call];
        [[ExAdsHeader shareHeader] ExAdsShowRewardedVideo];
    });
}

#pragma mark - Resolving pending calls (each resolves at most once)

- (void)resolveInterstitialShown:(BOOL)shown error:(nullable NSString *)error {
    dispatch_async(dispatch_get_main_queue(), ^{
        CAPPluginCall *call = self.pendingInterstitialCall;
        if (call == nil) return;
        self.pendingInterstitialCall = nil;
        NSMutableDictionary *result = [@{@"shown": @(shown)} mutableCopy];
        if (error != nil) result[@"error"] = error;
        [call resolve:result];
    });
}

- (void)resolveRewarded:(BOOL)rewarded error:(nullable NSString *)error {
    dispatch_async(dispatch_get_main_queue(), ^{
        CAPPluginCall *call = self.pendingRewardedCall;
        if (call == nil) return;
        self.pendingRewardedCall = nil;
        NSMutableDictionary *result = [@{@"rewarded": @(rewarded)} mutableCopy];
        if (error != nil) result[@"error"] = error;
        [call resolve:result];
    });
}

#pragma mark - Timeouts (game must never wait forever on the SDK)

- (void)armTimeoutForInterstitialCall:(CAPPluginCall *)call {
    __weak __typeof(self) weakSelf = self;
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(kAdsShowTimeout * NSEC_PER_SEC)),
                   dispatch_get_main_queue(), ^{
        if (weakSelf.pendingInterstitialCall == call) {
            [weakSelf resolveInterstitialShown:NO error:@"interstitial_timeout"];
        }
    });
}

- (void)armTimeoutForRewardedCall:(CAPPluginCall *)call {
    __weak __typeof(self) weakSelf = self;
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(kAdsShowTimeout * NSEC_PER_SEC)),
                   dispatch_get_main_queue(), ^{
        if (weakSelf.pendingRewardedCall == call) {
            [weakSelf resolveRewarded:NO error:@"rewarded_timeout"];
        }
    });
}

- (void)armTimeoutForBuyCall:(CAPPluginCall *)call {
    __weak __typeof(self) weakSelf = self;
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(kAdsPurchaseTimeout * NSEC_PER_SEC)),
                   dispatch_get_main_queue(), ^{
        if (weakSelf.pendingBuyCall == call) {
            [weakSelf resolveBuySuccess:NO error:@"purchase_timeout"];
        }
    });
}

- (void)armTimeoutForRestoreCall:(CAPPluginCall *)call {
    __weak __typeof(self) weakSelf = self;
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(kAdsPurchaseTimeout * NSEC_PER_SEC)),
                   dispatch_get_main_queue(), ^{
        if (weakSelf.pendingRestoreCall == call) {
            [weakSelf resolveRestoreSuccess:NO productIds:@[] error:@"restore_timeout"];
        }
    });
}

@end
