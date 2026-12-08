import cutinAegisAutomatonUrl from '../assets/images/cutin_v3_aegis_1796352994828.jpg';
import cutinAshInquisitorUrl from '../assets/images/cutin_v6_inquisitor_1796381528651.jpg';
import cutinFieldChirurgeonUrl from '../assets/images/cutin_v4_chirurgeon_1796372767559.jpg';
import cutinIroncladMortarUrl from '../assets/images/cutin_v6_mortar_1796381525661.jpg';
import cutinSiegeDreadnoughtUrl from '../assets/images/cutin_v6_dreadnought_1796381527633.jpg';
import cutinVoltaicSniperUrl from '../assets/images/cutin_v4_sniper_1796372765063.jpg';
import ironMetalTexUrl from '../assets/images/iron_metal_tex_1795766703157.jpg';
import portraitHierophantGoldUrl from '../assets/images/portrait_hierophant_gold_1796031195912.jpg';
import portraitMedicWhiteUrl from '../assets/images/portrait_medic_white_1796031192442.jpg';
import portraitSheet1Url from '../assets/images/portrait_sheet_1_1796004217946.jpg';
import portraitSheet2Url from '../assets/images/portrait_sheet_2_1796004219234.jpg';
import portraitSheet3Url from '../assets/images/portrait_sheet_3_1796004220870.jpg';
import portraitTinkerBlueUrl from '../assets/images/portrait_tinker_blue_1796031192591.jpg';
import spriteBarracksGunUrl from '../assets/images/sprite_barracks_gun_1796020998634.jpg';
import spriteBarracksHeavyUrl from '../assets/images/sprite_barracks_heavy_1796021000060.jpg';
import spriteBarracksSupportUrl from '../assets/images/sprite_barracks_support_1796020998986.jpg';
import spriteFoundryUrl from '../assets/images/sprite_foundry_1795766709654.jpg';
import spriteKeepEnemyUrl from '../assets/images/sprite_keep_enemy_1795766708690.jpg';
import spriteKeepPlayerUrl from '../assets/images/sprite_keep_player_1795766706314.jpg';
import spriteTurretBaseUrl from '../assets/images/sprite_turret_base_1796019534387.jpg';
import spriteTurretHeadUrl from '../assets/images/sprite_turret_head_1796019533319.jpg';
import texHexEnemyUrl from '../assets/images/tex_hex_enemy_1796001673926.jpg';
import texHexPlayerUrl from '../assets/images/tex_hex_player_1796001674032.jpg';
import texSeaStormUrl from '../assets/images/tex_sea_storm_1796001674300.jpg';
import uiBadgeSquareUrl from '../assets/images/ui_badge_square_1796002854475.jpg';
import uiBtnGold9SliceUrl from '../assets/images/ui_btn_gold_9slice_1796002861037.jpg';
import uiBtnSteel9SliceUrl from '../assets/images/ui_btn_steel_9slice_1796002858473.jpg';
import uiDeployBtnUrl from '../assets/images/ui_deploy_btn_plate_1796001669366.jpg';
import uiGaugeSlot9SliceUrl from '../assets/images/ui_gauge_slot_9slice_1796002861004.jpg';
import uiNavActiveUrl from '../assets/images/ui_nav_active_1796002856921.jpg';
import uiNavIdleUrl from '../assets/images/ui_nav_idle_1796002854755.jpg';
import uiTitlePlaqueUrl from '../assets/images/ui_title_plaque_1796001668895.jpg';
import { UNITS } from '../data/units';
import type { Rarity, UnitId } from '../types/game';
import {
  chromaKeyAndCrop,
  chromaKeyRect,
  extractWhiteBgCutout,
  slicePortraitQuadCanvas,
  stripOuterWhiteCorners,
  tintEnemySprite,
} from './imageProcessing';

const CIRCLE_RARITY_RING: Record<Rarity, string> = {
  common: '#CBD5E1',
  rare: '#38BDF8',
  epic: '#C084FC',
  legendary: '#FACC15',
};

function createCirclePortraitCanvas(src: HTMLCanvasElement, rarity: Rarity): HTMLCanvasElement {
  const size = 96;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const half = size / 2;
  const r = half - 4.5;

  // Dark ink backing rim
  ctx.fillStyle = '#070A0D';
  ctx.beginPath();
  ctx.arc(half, half, half - 0.5, 0, Math.PI * 2);
  ctx.fill();

  // Clipped circular portrait baked ONCE
  ctx.save();
  ctx.beginPath();
  ctx.arc(half, half, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(src, half - r, half - r, r * 2, r * 2);
  ctx.restore();

  // Metallic rarity bezel baked ONCE
  ctx.strokeStyle = CIRCLE_RARITY_RING[rarity];
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.arc(half, half, r, 0, Math.PI * 2);
  ctx.stroke();

  return c;
}

export type SpriteKey =
  | 'keep_player'
  | 'keep_enemy'
  | 'foundry'
  | 'barracks_gun'
  | 'barracks_support'
  | 'barracks_heavy'
  | 'turret_base'
  | 'turret_head';

export type TextureKey = 'metal' | 'hex_player' | 'hex_enemy' | 'sea_storm';

export interface UiSkinUrls {
  deployPlate: string | null;
  titlePlaque: string | null;
  badgeSquare: string | null;
  navIdle: string | null;
  navActive: string | null;
}

const SINGLE_SPRITE_URLS: Record<SpriteKey, string> = {
  keep_player: spriteKeepPlayerUrl,
  keep_enemy: spriteKeepEnemyUrl,
  foundry: spriteFoundryUrl,
  barracks_gun: spriteBarracksGunUrl,
  barracks_support: spriteBarracksSupportUrl,
  barracks_heavy: spriteBarracksHeavyUrl,
  turret_base: spriteTurretBaseUrl,
  turret_head: spriteTurretHeadUrl,
};

const SINGLE_PORTRAIT_URLS: Partial<Record<UnitId, string>> = {
  scrap_hound: portraitMedicWhiteUrl,
  sapper_engineer: portraitTinkerBlueUrl,
  ash_inquisitor: portraitHierophantGoldUrl,
};

const TEXTURE_URLS: Record<TextureKey, string> = {
  metal: ironMetalTexUrl,
  hex_player: texHexPlayerUrl,
  hex_enemy: texHexEnemyUrl,
  sea_storm: texSeaStormUrl,
};

const PORTRAIT_SHEETS: Array<{ url: string; units: [UnitId | null, UnitId | null, UnitId | null, UnitId | null] }> = [
  {
    url: portraitSheet1Url,
    units: ['trench_warden', 'rivet_gunner', null, 'cinder_trooper'],
  },
  {
    url: portraitSheet2Url,
    units: ['piston_lancer', null, 'aegis_automaton', 'voltaic_sniper'],
  },
  {
    url: portraitSheet3Url,
    units: ['field_chirurgeon', 'siege_dreadnought', null, 'ironclad_mortar'],
  },
];

const CUTIN_ART_URLS: Partial<Record<UnitId, string>> = {
  aegis_automaton: cutinAegisAutomatonUrl,
  voltaic_sniper: cutinVoltaicSniperUrl,
  field_chirurgeon: cutinFieldChirurgeonUrl,
  siege_dreadnought: cutinSiegeDreadnoughtUrl,
  ironclad_mortar: cutinIroncladMortarUrl,
  ash_inquisitor: cutinAshInquisitorUrl,
};

class SpriteAtlas {
  private readonly sprites = new Map<string, HTMLCanvasElement>();
  private readonly portraits = new Map<UnitId, string>();
  private readonly cutins = new Map<UnitId, string>();
  private readonly circlePortraitCanvases = new Map<UnitId, HTMLCanvasElement>();
  private readonly textures = new Map<TextureKey, HTMLImageElement>();
  private readonly listeners = new Set<() => void>();
  private uiSkins: UiSkinUrls = {
    deployPlate: null,
    titlePlaque: null,
    badgeSquare: null,
    navIdle: null,
    navActive: null,
  };
  private initialized = false;
  private taskQueues: [Array<() => void>, Array<() => void>, Array<() => void>] = [[], [], []];
  private queueFlushScheduled = false;

  private enqueueAtlasTask(priority: 0 | 1 | 2, task: () => void): void {
    this.taskQueues[priority].push(task);
    if (!this.queueFlushScheduled) {
      this.queueFlushScheduled = true;
      window.setTimeout(() => this.flushNextAtlasTask(), 0);
    }
  }

  private flushNextAtlasTask(): void {
    this.queueFlushScheduled = false;
    const next =
      this.taskQueues[0].shift() ??
      this.taskQueues[1].shift() ??
      this.taskQueues[2].shift();
    if (!next) return;
    next();
    if (
      this.taskQueues[0].length > 0 ||
      this.taskQueues[1].length > 0 ||
      this.taskQueues[2].length > 0
    ) {
      this.queueFlushScheduled = true;
      window.setTimeout(() => this.flushNextAtlasTask(), 0);
    }
  }

  public init(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    for (const [key, url] of Object.entries(TEXTURE_URLS) as Array<[TextureKey, string]>) {
      const img = new Image();
      img.src = url;
      img.onload = () => this.textures.set(key, img);
    }

    // Priority 0: Transparent hand-painted UI plates & 9-slice skins needed for instant Lobby paint
    this.loadUiSkin('deployPlate', uiDeployBtnUrl, 640);
    this.loadUiSkin('titlePlaque', uiTitlePlaqueUrl, 640);
    this.loadUiSkin('badgeSquare', uiBadgeSquareUrl, 280);
    this.loadUiSkin('navIdle', uiNavIdleUrl, 360);
    this.loadUiSkin('navActive', uiNavActiveUrl, 360);

    this.loadNineSliceCssVar('--skin-steel-9slice', uiBtnSteel9SliceUrl, 520);
    this.loadNineSliceCssVar('--skin-gold-9slice', uiBtnGold9SliceUrl, 520);
    this.loadNineSliceCssVar('--skin-gauge-9slice', uiGaugeSlot9SliceUrl, 520);

    // Priority 1: Portraits & battle building sprites (yielded per task so main thread stays <16ms)
    for (const sheet of PORTRAIT_SHEETS) {
      const img = new Image();
      img.src = sheet.url;
      img.onload = () => {
        const coords: Array<[0 | 1, 0 | 1]> = [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ];
        sheet.units.forEach((uid, idx) => {
          if (!uid) return;
          this.enqueueAtlasTask(1, () => {
            const [col, row] = coords[idx];
            const canvas = slicePortraitQuadCanvas(img, col, row, 180);
            this.circlePortraitCanvases.set(uid, createCirclePortraitCanvas(canvas, UNITS[uid].rarity));
            this.portraits.set(uid, canvas.toDataURL('image/jpeg', 0.92));
            this.emit();
          });
        });
      };
    }

    for (const [uid, url] of Object.entries(SINGLE_PORTRAIT_URLS) as Array<[UnitId, string]>) {
      const img = new Image();
      img.src = url;
      img.onload = () => {
        this.enqueueAtlasTask(1, () => {
          const canvas = document.createElement('canvas');
          canvas.width = 180;
          canvas.height = 180;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, 0, 0, 180, 180);
          this.circlePortraitCanvases.set(uid, createCirclePortraitCanvas(canvas, UNITS[uid].rarity));
          this.portraits.set(uid, canvas.toDataURL('image/jpeg', 0.92));
          this.emit();
        });
      };
    }

    for (const [key, url] of Object.entries(SINGLE_SPRITE_URLS) as Array<[SpriteKey, string]>) {
      const img = new Image();
      img.src = url;
      img.onload = () => {
        this.enqueueAtlasTask(1, () => {
          const clean = chromaKeyAndCrop(img, 0, 0, img.naturalWidth, img.naturalHeight, 192);
          this.registerSprite(key, clean);
        });
      };
    }

    // Priority 2: Full-body transparent cutouts for Epic & Legendary battle unlock Cut-Ins
    for (const [uid, url] of Object.entries(CUTIN_ART_URLS) as Array<[UnitId, string]>) {
      const img = new Image();
      img.src = url;
      img.onload = () => {
        this.enqueueAtlasTask(2, () => {
          const clean = extractWhiteBgCutout(img, 512);
          this.cutins.set(uid, clean.toDataURL('image/png'));
          this.emit();
        });
      };
    }
  }

  private registerSprite(key: SpriteKey, clean: HTMLCanvasElement): void {
    this.sprites.set(key, clean);
    if (key !== 'keep_player' && key !== 'keep_enemy') {
      this.sprites.set(`${key}_enemy`, tintEnemySprite(clean));
    }
    this.emit();
  }

  private loadUiSkin(slot: keyof UiSkinUrls, url: string, maxW: number): void {
    const img = new Image();
    img.src = url;
    img.onload = () => {
      this.enqueueAtlasTask(0, () => {
        const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
        const w = Math.min(maxW, img.naturalWidth);
        const h = Math.max(1, Math.round(w * aspect));
        const clean = chromaKeyRect(img, w, h);
        this.uiSkins = { ...this.uiSkins, [slot]: clean.toDataURL('image/png') };
        this.emit();
      });
    };
  }

  private loadNineSliceCssVar(cssVar: string, url: string, maxW: number): void {
    const img = new Image();
    img.src = url;
    img.onload = () => {
      this.enqueueAtlasTask(0, () => {
        const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
        const w = Math.min(maxW, img.naturalWidth);
        const h = Math.max(1, Math.round(w * aspect));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        stripOuterWhiteCorners(ctx, w, h);
        canvas.toBlob((blob) => {
          if (!blob) return;
          const blobUrl = URL.createObjectURL(blob);
          document.documentElement.style.setProperty(cssVar, `url("${blobUrl}")`);
        }, 'image/png');
      });
    };
  }

  private emit(): void {
    for (const cb of this.listeners) cb();
  }

  public getUiSkins(): UiSkinUrls {
    if (!this.initialized) this.init();
    return this.uiSkins;
  }

  public getPortraitUrl(unitId: UnitId): string | null {
    if (!this.initialized) this.init();
    return this.portraits.get(unitId) ?? null;
  }

  public getCutInUrl(unitId: UnitId): string | null {
    if (!this.initialized) this.init();
    return this.cutins.get(unitId) ?? null;
  }

  public getCirclePortraitCanvas(unitId: UnitId): HTMLCanvasElement | null {
    if (!this.initialized) this.init();
    return this.circlePortraitCanvases.get(unitId) ?? null;
  }

  public subscribeUiSkins(cb: () => void): () => void {
    if (!this.initialized) this.init();
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  public get(key: SpriteKey, enemyVariant = false): HTMLCanvasElement | null {
    if (!this.initialized) this.init();
    if (enemyVariant && key !== 'keep_player' && key !== 'keep_enemy') {
      return this.sprites.get(`${key}_enemy`) ?? this.sprites.get(key) ?? null;
    }
    return this.sprites.get(key) ?? null;
  }

  public getTexture(key: TextureKey): HTMLImageElement | null {
    if (!this.initialized) this.init();
    return this.textures.get(key) ?? null;
  }
}

export const spriteAtlas = new SpriteAtlas();
