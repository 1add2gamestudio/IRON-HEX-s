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
import spriteUnitDreadUrl from '../assets/images/sprite_unit_dread_1795766838027.jpg';
import spriteUnitHierophantGoldUrl from '../assets/images/sprite_unit_hierophant_gold_1796031284063.jpg';
import spriteUnitMedicWhiteUrl from '../assets/images/sprite_unit_medic_white_1796031277109.jpg';
import spriteUnitTankUrl from '../assets/images/sprite_unit_tank_1795766842523.jpg';
import spriteUnitTinkerFullUrl from '../assets/images/sprite_unit_tinker_full_1796031326958.jpg';
import spriteUnitTrooperUrl from '../assets/images/sprite_unit_trooper_1795766840387.jpg';
import spriteUnitsExtraUrl from '../assets/images/sprite_units_extra_1796001676309.jpg';
import spriteUnitsMissing4Url from '../assets/images/sprite_units_missing4_1796004223041.jpg';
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
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const half = size / 2;
  const r = half - 3;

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
  ctx.lineWidth = 2.6;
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
  | 'turret_head'
  | 'unit_shield'
  | 'unit_trooper'
  | 'unit_hound'
  | 'unit_flamer'
  | 'unit_lancer'
  | 'unit_sapper'
  | 'unit_aegis'
  | 'unit_tesla'
  | 'unit_medic'
  | 'unit_dread'
  | 'unit_inquisitor'
  | 'unit_tank';

export type TextureKey = 'metal' | 'hex_player' | 'hex_enemy' | 'sea_storm';

export interface UiSkinUrls {
  deployPlate: string | null;
  titlePlaque: string | null;
  badgeSquare: string | null;
  navIdle: string | null;
  navActive: string | null;
}

const SINGLE_SPRITE_URLS: Partial<Record<SpriteKey, string>> = {
  keep_player: spriteKeepPlayerUrl,
  keep_enemy: spriteKeepEnemyUrl,
  foundry: spriteFoundryUrl,
  barracks_gun: spriteBarracksGunUrl,
  barracks_support: spriteBarracksSupportUrl,
  barracks_heavy: spriteBarracksHeavyUrl,
  turret_base: spriteTurretBaseUrl,
  turret_head: spriteTurretHeadUrl,
  unit_dread: spriteUnitDreadUrl,
  unit_trooper: spriteUnitTrooperUrl,
  unit_tank: spriteUnitTankUrl,
  unit_hound: spriteUnitMedicWhiteUrl,
  unit_sapper: spriteUnitTinkerFullUrl,
  unit_inquisitor: spriteUnitHierophantGoldUrl,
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

class SpriteAtlas {
  private readonly sprites = new Map<string, HTMLCanvasElement>();
  private readonly portraits = new Map<UnitId, string>();
  private readonly portraitCanvases = new Map<UnitId, HTMLCanvasElement>();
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

  public init(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    for (const [key, url] of Object.entries(TEXTURE_URLS) as Array<[TextureKey, string]>) {
      const img = new Image();
      img.src = url;
      img.onload = () => this.textures.set(key, img);
    }

    for (const [key, url] of Object.entries(SINGLE_SPRITE_URLS) as Array<[SpriteKey, string]>) {
      const img = new Image();
      img.src = url;
      const maxDim = key.startsWith('unit_') ? 144 : 192;
      img.onload = () => {
        const clean = chromaKeyAndCrop(img, 0, 0, img.naturalWidth, img.naturalHeight, maxDim);
        this.registerSprite(key, clean);
      };
    }

    // Slice first 2x2 unit sprite sheet (shield, flamer, tesla)
    this.loadSpriteSheet(spriteUnitsExtraUrl, [
      { key: 'unit_shield', fx: 0, fy: 0, fw: 0.5, fh: 0.5 },
      { key: 'unit_flamer', fx: 0.5, fy: 0, fw: 0.5, fh: 0.5 },
      { key: 'unit_tesla', fx: 0, fy: 0.5, fw: 0.5, fh: 0.5 },
    ]);

    // Slice second 2x2 unit sprite sheet with tailored bounds so piston lancer spear never clips
    this.loadSpriteSheet(spriteUnitsMissing4Url, [
      { key: 'unit_lancer', fx: 0, fy: 0, fw: 0.575, fh: 0.49 },
      { key: 'unit_medic', fx: 0, fy: 0.5, fw: 0.48, fh: 0.5 },
      { key: 'unit_aegis', fx: 0.49, fy: 0.49, fw: 0.51, fh: 0.51 },
    ]);

    // Slice retained hand-painted 2x2 portrait sheets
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
          const [col, row] = coords[idx];
          const canvas = slicePortraitQuadCanvas(img, col, row, 180);
          this.portraitCanvases.set(uid, canvas);
          this.circlePortraitCanvases.set(uid, createCirclePortraitCanvas(canvas, UNITS[uid].rarity));
          this.portraits.set(uid, canvas.toDataURL('image/jpeg', 0.92));
        });
        this.emit();
      };
    }

    // Load bespoke standalone hand-painted portraits for the 3 new Healer units
    for (const [uid, url] of Object.entries(SINGLE_PORTRAIT_URLS) as Array<[UnitId, string]>) {
      const img = new Image();
      img.src = url;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 180;
        canvas.height = 180;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, 0, 0, 180, 180);
        this.portraitCanvases.set(uid, canvas);
        this.circlePortraitCanvases.set(uid, createCirclePortraitCanvas(canvas, UNITS[uid].rarity));
        this.portraits.set(uid, canvas.toDataURL('image/jpeg', 0.92));
        this.emit();
      };
    }

    // Transparent hand-painted UI plates
    this.loadUiSkin('deployPlate', uiDeployBtnUrl, 640);
    this.loadUiSkin('titlePlaque', uiTitlePlaqueUrl, 640);
    this.loadUiSkin('badgeSquare', uiBadgeSquareUrl, 280);
    this.loadUiSkin('navIdle', uiNavIdleUrl, 360);
    this.loadUiSkin('navActive', uiNavActiveUrl, 360);

    // Corner-cleaned 9-slice UI plates bound to CSS variables
    this.loadNineSliceCssVar('--skin-steel-9slice', uiBtnSteel9SliceUrl, 520);
    this.loadNineSliceCssVar('--skin-gold-9slice', uiBtnGold9SliceUrl, 520);
    this.loadNineSliceCssVar('--skin-gauge-9slice', uiGaugeSlot9SliceUrl, 520);
  }

  private loadSpriteSheet(
    url: string,
    regions: Array<{ key: SpriteKey; fx: number; fy: number; fw: number; fh: number }>
  ): void {
    const img = new Image();
    img.src = url;
    img.onload = () => {
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      for (const r of regions) {
        const clean = chromaKeyAndCrop(
          img,
          Math.floor(iw * r.fx),
          Math.floor(ih * r.fy),
          Math.floor(iw * r.fw),
          Math.floor(ih * r.fh),
          144
        );
        this.registerSprite(r.key, clean);
      }
    };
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
      const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
      const w = Math.min(maxW, img.naturalWidth);
      const h = Math.max(1, Math.round(w * aspect));
      const clean = chromaKeyRect(img, w, h);
      this.uiSkins = { ...this.uiSkins, [slot]: clean.toDataURL('image/png') };
      this.emit();
    };
  }

  private loadNineSliceCssVar(cssVar: string, url: string, maxW: number): void {
    const img = new Image();
    img.src = url;
    img.onload = () => {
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

  public getPortraitCanvas(unitId: UnitId): HTMLCanvasElement | null {
    if (!this.initialized) this.init();
    return this.portraitCanvases.get(unitId) ?? null;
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

  public getMetalTexture(): HTMLImageElement | null {
    return this.getTexture('metal');
  }
}

export const spriteAtlas = new SpriteAtlas();
