import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  Brand,
  Category,
  GarmentCondition,
  ProductDetail,
  ProductImage,
  StyleEra
} from '../../core/models/catalog.models';
import { AuthService } from '../../core/services/auth.service';
import { FALLBACK_BRANDS, FALLBACK_CATEGORIES } from '../../core/services/catalog.fallback.data';
import { CatalogService } from '../../core/services/catalog.service';
import { CheckoutService } from '../../core/services/checkout.service';
import { CustomCatalogService } from '../../core/services/custom-catalog.service';
import {
  DEFAULT_SITE_BACKGROUND,
  DocoTheme,
  SiteBackgroundConfig,
  ThemeService
} from '../../core/services/theme.service';
import {
  ACCESSORY_SIZES,
  PANTS_SIZES,
  STANDARD_SIZES,
  encodeAvailableSizes,
  encodeSizeOptions,
  formatSizesSummary,
  normalizeSizeToken,
  parseAvailableSizes,
  parseSizeOptions
} from '../../core/utils/size-availability';
import { DocoSectionHeaderComponent } from '../../shared/components/doco-section-header.component';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/heic',
  'image/heif',
  'image/gif',
  'image/bmp'
]);
const ALLOWED_IMAGE_EXT = /\.(jpe?g|png|webp|avif|heic|heif|gif|bmp)$/i;
const MAX_IMAGE_BYTES = 30 * 1024 * 1024; // 30 MB input accepted; auto-compressed to ~25-120 KB
const MAX_BG_GIF_BYTES = 900 * 1024; // 900 KB animated GIF background limit (external URLs use 0 DB bytes)
const MAX_PHOTOS_PER_ITEM = 5; // Front + Back + up to 3 details
const MAX_ITEM_PAYLOAD_BYTES = 550 * 1024; // 550 KB hard cap per garment in Supabase DB
const MAX_CUSTOM_ITEMS = 250;

@Component({
  selector: 'doco-admin-page',
  standalone: true,
  imports: [FormsModule, RouterLink, DocoSectionHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="doco-container admin-wrap">
      <div class="admin-topbar">
        <doco-section-header
          eyebrow="CONSOLA DEL DUEÑO // THEDOCOO"
          title="INVENTARIO, FOTOS, STOCK, TALLAS Y PRECIOS"
        />
        <div class="admin-top-actions font-mono">
          <a routerLink="/" class="top-btn">VER CATÁLOGO →</a>
          <button type="button" class="top-btn top-btn--logout" (click)="logout()">CERRAR SESIÓN</button>
        </div>
      </div>

      <!-- LIVE CLOUD SYNC STATUS BANNER -->
      <div class="sync-banner font-mono" [class.is-warning]="!auth.isServerAuthenticated() || customCatalog.syncStatus() === 'error'">
        <div class="sync-info">
          <strong class="sync-label">
            @if (!auth.isServerAuthenticated()) {
              SINCRONIZACIÓN PAUSADA (SESIÓN LOCAL)
            } @else if (customCatalog.syncStatus() === 'syncing') {
              SINCRONIZANDO CON EL SERVIDOR...
            } @else if (customCatalog.syncStatus() === 'error') {
              ERROR DE CONEXIÓN AL SERVIDOR
            } @else {
              SERVIDOR EN VIVO CONECTADO
            }
          </strong>
          <span class="sync-desc">{{ customCatalog.syncMessage() }}</span>
          <span
            class="quota-strip"
            [class.is-warn]="customCatalog.customItemCount() >= 200 && customCatalog.customItemCount() < 250"
            [class.is-full]="customCatalog.customItemCount() >= 250"
          >
            ARCHIVO: {{ customCatalog.customItemCount() }} / 250 PIEZAS SUBIDAS · MODO BAJO CONSUMO ACTIVO
          </span>
        </div>
        <div class="sync-actions">
          @if (!auth.isServerAuthenticated()) {
            <button type="button" class="mini-btn" (click)="reconnectAdmin()">
              RECONECTAR SESIÓN →
            </button>
          } @else {
            <button type="button" class="mini-btn mini-btn--zero" (click)="refreshFromServer()">
              ACTUALIZAR ESTADO
            </button>
          }
        </div>
      </div>

      <!-- INTRO BACKGROUND (GIF / IMAGE) & CATALOG THEME MANAGER -->
      <section class="admin-card bg-manager-card font-mono">
        <div class="bg-manager-head">
          <div>
            <h2 class="section-sub">+ FONDO DE LA INTRO (GIF / IMAGEN) Y TEMA DEL CATÁLOGO</h2>
            <p class="inv-sub">El GIF o imagen subida sale SOLO en la portada de entrada (detrás del logo). El tema (Dark / White / Humo / Estudio) aplica al catálogo.</p>
          </div>
          <button
            type="button"
            class="mini-btn mini-btn--zero"
            (click)="bgPanelOpen.set(!bgPanelOpen())"
          >
            {{ bgPanelOpen() ? 'OCULTAR −' : 'CONFIGURAR +' }}
          </button>
        </div>

        @if (bgPanelOpen()) {
          <div class="bg-manager-body">
            <span class="opt-block-label">TEMA DEL CATÁLOGO (DESPUÉS DE ENTRAR)</span>
            <div class="bg-mode-pills">
              <button type="button" class="size-toggle-btn" [class.is-available]="bgDraftMode() === 'dark'" [class.is-agotada]="bgDraftMode() !== 'dark'" (click)="setBgDraftMode('dark')">DARK</button>
              <button type="button" class="size-toggle-btn" [class.is-available]="bgDraftMode() === 'light'" [class.is-agotada]="bgDraftMode() !== 'light'" (click)="setBgDraftMode('light')">WHITE</button>
              <button type="button" class="size-toggle-btn" [class.is-available]="bgDraftMode() === 'vapor'" [class.is-agotada]="bgDraftMode() !== 'vapor'" (click)="setBgDraftMode('vapor')">HUMO ANIMADO</button>
              <button type="button" class="size-toggle-btn" [class.is-available]="bgDraftMode() === 'studio'" [class.is-agotada]="bgDraftMode() !== 'studio'" (click)="setBgDraftMode('studio')">ESTUDIO CLARO</button>
            </div>

            <div class="grid-2">
              <div class="custom-opt-field">
                <span class="opt-block-label">SUBIR GIF (MÁX 900 KB — O URL HTTPS SIN LÍMITE / 0 KB EN BD)</span>
                <label class="file-picker bg-file-picker">
                  <input type="file" accept="image/gif,image/webp,image/jpeg,image/png,image/avif" (change)="onBgFileSelected($event)" />
                  <span>+ SELECCIONAR GIF O IMAGEN DE FONDO</span>
                </label>
                <input
                  type="text"
                  [(ngModel)]="bgCustomUrl"
                  name="bgCustomUrl"
                  placeholder="O pega URL https://... (.gif, .webp, .jpg)"
                  (ngModelChange)="onBgUrlChanged($event)"
                />
              </div>

              <div class="custom-opt-field">
                <span class="opt-block-label">CONTRASTE DEL TEXTO Y OPACIDAD</span>
                <div class="bg-mode-pills">
                  <button
                    type="button"
                    class="size-toggle-btn"
                    [class.is-available]="bgContrast() === 'dark'"
                    [class.is-agotada]="bgContrast() !== 'dark'"
                    (click)="bgContrast.set('dark')"
                  >
                    TEXTO BLANCO
                  </button>
                  <button
                    type="button"
                    class="size-toggle-btn"
                    [class.is-available]="bgContrast() === 'light'"
                    [class.is-agotada]="bgContrast() !== 'light'"
                    (click)="bgContrast.set('light')"
                  >
                    TEXTO NEGRO
                  </button>
                </div>
                <label class="bg-slider-label">
                  <span>OSCURECIDO / VELADURA: {{ Math.round(bgOverlayOpacity() * 100) }}%</span>
                  <input
                    type="range"
                    min="0"
                    max="0.75"
                    step="0.05"
                    [value]="bgOverlayOpacity()"
                    (input)="onBgOpacityInput($event)"
                  />
                </label>
              </div>
            </div>

            @if (bgCustomUrl.trim() || bgDraftMode() === 'vapor' || bgDraftMode() === 'studio') {
              <div class="bg-preview-strip" [class.is-light-preview]="bgDraftMode() === 'studio' || (bgDraftMode() === 'custom' && bgContrast() === 'light')">
                @if (bgCustomUrl.trim()) {
                  <img [src]="bgCustomUrl" alt="Vista previa de fondo" class="bg-preview-img" />
                  <div class="bg-preview-scrim" [class.is-light]="bgContrast() === 'light'" [style.opacity]="bgOverlayOpacity()"></div>
                }
                <span class="bg-preview-label">THEDOCOO · VISTA PREVIA ({{ bgDraftMode().toUpperCase() }})</span>
              </div>
            }

            @if (bgFeedback()) {
              <p class="feedback" [class.feedback--error]="bgFeedbackIsError()">{{ bgFeedback() }}</p>
            }

            <div class="inv-actions-top">
              <button type="button" class="mini-btn" (click)="saveSiteBackground()">
                GUARDAR FONDO EN VIVO →
              </button>
              @if (bgCustomUrl.trim()) {
                <button type="button" class="mini-btn mini-btn--del" (click)="clearCustomBackground()">
                  QUITAR GIF / IMAGEN
                </button>
              }
            </div>
          </div>
        }
      </section>

      <form class="admin-card" (ngSubmit)="createPiece()" novalidate>
        <div class="create-kind-tabs font-mono" role="tablist" aria-label="Tipo de artículo">
          <button
            type="button"
            class="kind-tab"
            [class.is-active]="itemKind() === 'garment'"
            (click)="setItemKind('garment')"
          >
            + AGREGAR PRENDA
          </button>
          <button
            type="button"
            class="kind-tab"
            [class.is-active]="itemKind() === 'accessory'"
            (click)="setItemKind('accessory')"
          >
            + AGREGAR ACCESORIO (YZY)
          </button>
        </div>

        @if (itemKind() === 'accessory') {
          <div class="custom-opt-field accessory-group-box font-mono">
            <span class="opt-block-label">GRUPO DEL ACCESORIO (SE AGRUPAN COMO VARIANTES ESTILO YZY)</span>
            <p class="acc-hint">
              Todos los artículos con el mismo grupo (ej. Cinturones o Discos CD) se ven bajo el primero y al darle clic se despliegan los demás sin saturar la página.
            </p>
            <div class="opt-input-row">
              <input
                type="text"
                [(ngModel)]="accessoryGroup"
                name="accessoryGroup"
                placeholder="Ej. Cinturones, Gorras, Lentes, Vinilos, Discos CD..."
                maxlength="40"
              />
              <button
                type="button"
                class="mini-btn mini-btn--zero"
                (click)="saveCustomOption('accessoryGroups', accessoryGroup)"
                title="Guardar este grupo de accesorios"
              >
                + GUARDAR
              </button>
            </div>
            <div class="opt-chips">
              @for (grp of customCatalog.adminOptions().accessoryGroups; track grp) {
                <span class="opt-chip" [class.is-active]="accessoryGroup === grp">
                  <button type="button" class="opt-chip__pick" (click)="accessoryGroup = grp">{{ grp }}</button>
                  <button type="button" class="opt-chip__del" (click)="removeCustomOption('accessoryGroups', grp)" title="Quitar grupo">×</button>
                </span>
              }
            </div>
          </div>
        }

        <div class="grid-2">
          <label class="font-mono">
            <span>{{ itemKind() === 'accessory' ? 'SKU ÚNICO (EJ. ACC-01, BLT-01, CD-01)' : 'SKU ÚNICO (EJ. TS-036, DP-01, S-009)' }}</span>
            <input type="text" [(ngModel)]="sku" (ngModelChange)="syncDraftSizesFromMetadata()" name="sku" [placeholder]="itemKind() === 'accessory' ? 'ACC-01' : 'TS-036'" maxlength="24" />
          </label>
          <label class="font-mono">
            <span>TÍTULO DE LA PIEZA</span>
            <input type="text" [(ngModel)]="title" (ngModelChange)="syncDraftSizesFromMetadata()" name="title" [placeholder]="itemKind() === 'accessory' ? 'Cinturón Vintage...' : 'Playera / Pantalón Vintage...'" maxlength="150" />
          </label>
        </div>

        <label class="font-mono">
          <span>DESCRIPCIÓN (OPCIONAL)</span>
          <textarea [(ngModel)]="description" name="description" rows="2" placeholder="Detalles de la prenda o accesorio, estado, gráficos..." maxlength="500"></textarea>
        </label>

        <div class="grid-3">
          <label class="font-mono">
            <span>PRECIO MXN</span>
            <input type="number" [(ngModel)]="priceMxn" name="priceMxn" min="0" required />
          </label>
          <label class="font-mono">
            <span>MEDIDAS (OPCIONAL)</span>
            <input type="text" [(ngModel)]="measurements" name="measurements" placeholder="Pecho 58cm · Largo 74cm" maxlength="100" />
          </label>
          <label class="font-mono">
            <span>STOCK</span>
            <input type="number" [(ngModel)]="stock" name="stock" min="0" required />
          </label>
        </div>

        <!-- FLEXIBLE AVAILABLE SIZES (CLOTHING, PANTS 28-40, UNITALLA & CUSTOM) -->
        <div class="custom-opt-block font-mono">
          <div class="size-preset-row">
            <span class="opt-block-label">TALLAS (CLIC PARA ACTIVAR O AGOTAR · × PARA QUITAR)</span>
            <div class="size-presets">
              @if (!isDraftPants()) {
                <button type="button" class="preset-btn" (click)="applyNewSizePreset('clothing')">[ ROPA XS–XXL ]</button>
              }
              @if (isDraftPants()) {
                <button type="button" class="preset-btn" (click)="applyNewSizePreset('pants')">[ PANTALONES 28–40 ]</button>
              }
              @if (itemKind() === 'accessory' || !isDraftPants()) {
                <button type="button" class="preset-btn" (click)="applyNewSizePreset('unitalla')">[ UNITALLA ]</button>
              }
            </div>
          </div>
          <div class="size-toggle-pills">
            @for (sz of newPieceAllSizes(); track sz) {
              <span class="size-chip-wrap">
                <button
                  type="button"
                  class="size-toggle-btn"
                  [class.is-available]="newPieceAvailableSizes().includes(sz)"
                  [class.is-agotada]="!newPieceAvailableSizes().includes(sz)"
                  (click)="toggleNewPieceSize(sz)"
                >
                  {{ sz }}
                </button>
                <button
                  type="button"
                  class="size-chip-del"
                  (click)="removeNewPieceSize(sz)"
                  title="Quitar talla"
                >
                  ×
                </button>
              </span>
            }
          </div>
          <div class="opt-input-row size-custom-add">
            <input
              type="text"
              [(ngModel)]="customSizeInput"
              name="customSizeInput"
              placeholder="Ej. 29, 31, 30X32, 7 3/8..."
              maxlength="16"
              (keydown.enter)="$event.preventDefault(); addCustomNewPieceSize()"
            />
            <button type="button" class="mini-btn mini-btn--zero" (click)="addCustomNewPieceSize()">
              + TALLA
            </button>
          </div>
        </div>

        <!-- CUSTOMIZABLE OPTIONS: CATEGORY, BRAND, ERA, CONDITION -->
        <div class="grid-2 custom-opts-grid font-mono">
          <div class="custom-opt-field">
            <span class="opt-block-label">CATEGORÍA (ELIGE O ESCRIBE LA TUYA)</span>
            <div class="opt-input-row">
              <input
                type="text"
                [(ngModel)]="categoryName"
                (ngModelChange)="syncDraftSizesFromMetadata()"
                name="categoryName"
                placeholder="Ej. Playeras, Hoodies, Gorras..."
                maxlength="60"
                required
              />
              <button
                type="button"
                class="mini-btn mini-btn--zero"
                (click)="saveCustomOption('categories', categoryName)"
                title="Guardar esta categoría en tus opciones"
              >
                + GUARDAR
              </button>
            </div>
            <div class="opt-chips">
              @for (opt of customCatalog.adminOptions().categories; track opt) {
                <span class="opt-chip" [class.is-active]="categoryName === opt">
                  <button type="button" class="opt-chip__pick" (click)="categoryName = opt; syncDraftSizesFromMetadata()">{{ opt }}</button>
                  <button type="button" class="opt-chip__del" (click)="removeCustomOption('categories', opt)" title="Quitar opción">×</button>
                </span>
              }
            </div>
          </div>

          <div class="custom-opt-field">
            <span class="opt-block-label">MARCA (ELIGE O ESCRIBE LA TUYA)</span>
            <div class="opt-input-row">
              <input
                type="text"
                [(ngModel)]="brandName"
                name="brandName"
                placeholder="Ej. Ed Hardy, Carhartt, Propia..."
                maxlength="60"
                required
              />
              <button
                type="button"
                class="mini-btn mini-btn--zero"
                (click)="saveCustomOption('brands', brandName)"
                title="Guardar esta marca en tus opciones"
              >
                + GUARDAR
              </button>
            </div>
            <div class="opt-chips">
              @for (opt of customCatalog.adminOptions().brands; track opt) {
                <span class="opt-chip" [class.is-active]="brandName === opt">
                  <button type="button" class="opt-chip__pick" (click)="brandName = opt">{{ opt }}</button>
                  <button type="button" class="opt-chip__del" (click)="removeCustomOption('brands', opt)" title="Quitar opción">×</button>
                </span>
              }
            </div>
          </div>

          <div class="custom-opt-field">
            <span class="opt-block-label">ERA / ESTILO (ELIGE O ESCRIBE EL TUYO)</span>
            <div class="opt-input-row">
              <input
                type="text"
                [(ngModel)]="styleEraInput"
                name="styleEraInput"
                placeholder="Ej. Y2K, VINTAGE, 90S, LUXURY..."
                maxlength="40"
                required
              />
              <button
                type="button"
                class="mini-btn mini-btn--zero"
                (click)="saveCustomOption('eras', styleEraInput)"
                title="Guardar este estilo en tus opciones"
              >
                + GUARDAR
              </button>
            </div>
            <div class="opt-chips">
              @for (opt of customCatalog.adminOptions().eras; track opt) {
                <span class="opt-chip" [class.is-active]="styleEraInput === opt">
                  <button type="button" class="opt-chip__pick" (click)="styleEraInput = opt">{{ opt }}</button>
                  <button type="button" class="opt-chip__del" (click)="removeCustomOption('eras', opt)" title="Quitar opción">×</button>
                </span>
              }
            </div>
          </div>

          <div class="custom-opt-field">
            <span class="opt-block-label">CONDICIÓN (ELIGE O ESCRIBE LA TUYA)</span>
            <div class="opt-input-row">
              <input
                type="text"
                [(ngModel)]="conditionInput"
                name="conditionInput"
                placeholder="Ej. NUEVA 10/10, 9/10, VINTAGE..."
                maxlength="40"
                required
              />
              <button
                type="button"
                class="mini-btn mini-btn--zero"
                (click)="saveCustomOption('conditions', conditionInput)"
                title="Guardar esta condición en tus opciones"
              >
                + GUARDAR
              </button>
            </div>
            <div class="opt-chips">
              @for (opt of customCatalog.adminOptions().conditions; track opt) {
                <span class="opt-chip" [class.is-active]="conditionInput === opt">
                  <button type="button" class="opt-chip__pick" (click)="conditionInput = opt">{{ opt }}</button>
                  <button type="button" class="opt-chip__del" (click)="removeCustomOption('conditions', opt)" title="Quitar opción">×</button>
                </span>
              }
            </div>
          </div>
        </div>

        <!-- DIRECT PHOTO UPLOADER -->
        <div class="upload-box font-mono">
          <span class="upload-title">FOTOS DE LA PRENDA (1: FRENTE, 2: ESPALDA, 3+: DETALLE)</span>
          <label class="file-picker">
            <input type="file" accept="image/*" multiple (change)="onFilesSelected($event)" />
            <span>+ SELECCIONAR FOTOS DESDE CELULAR O PC</span>
          </label>

          @if (uploadedImages().length > 0) {
            <div class="preview-grid">
              @for (img of uploadedImages(); track $index) {
                <div class="preview-item">
                  <img [src]="img" [alt]="'Vista ' + ($index + 1)" />
                  <span class="preview-tag">
                    {{ $index === 0 ? 'FRENTE' : $index === 1 ? 'ESPALDA' : 'DETALLE ' + $index }}
                  </span>
                  <button type="button" class="preview-del" (click)="removeUploadedImage($index)">[X]</button>
                </div>
              }
            </div>
          }

          <label class="url-fallback">
            <span>O PEGA URL DE IMAGEN (OPCIONAL SI YA SUBISTE FOTOS)</span>
            <input type="text" [(ngModel)]="imageUrl" name="imageUrl" placeholder="/assets/archive/..." />
          </label>
        </div>

        @if (feedback()) {
          <div class="feedback-row">
            <p class="feedback font-mono" [class.feedback--error]="feedbackIsError()">{{ feedback() }}</p>
            @if (feedbackIsError() && !auth.isServerAuthenticated()) {
              <button type="button" class="mini-btn" (click)="reconnectAdmin()">
                RECONECTAR SESIÓN →
              </button>
            }
          </div>
        }

        <button type="submit" class="save-btn font-mono" [disabled]="saving()">
          {{ saving() ? 'PUBLICANDO...' : 'PUBLICAR PIEZA EN CATÁLOGO →' }}
        </button>
      </form>

      <!-- ALL PRODUCTS STOCK, PRICE, SIZE & DELETE MANAGER -->
      <div class="inventory-section font-mono">
        <div class="inv-header">
          <div>
            <h3>STOCK, TALLAS, PRECIOS Y PRENDAS ({{ filteredInventory().length }})</h3>
            <p class="inv-sub">Edita stock, talla o precio en cualquier prenda y pulsa GUARDAR para publicarlo en vivo a todos los dispositivos. Stock = 0 se muestra en gris y tachado.</p>
          </div>
          <div class="inv-actions-top">
            <input
              type="search"
              class="inv-search"
              [ngModel]="inventoryFilter()"
              (ngModelChange)="inventoryFilter.set($event)"
              placeholder="Filtrar SKU o nombre..."
            />
            @if (customCatalog.hiddenSkus().length > 0) {
              <button type="button" class="mini-btn mini-btn--zero" (click)="restoreDeleted()">
                RESTAURAR ELIMINADAS ({{ customCatalog.hiddenSkus().length }})
              </button>
            }
          </div>
        </div>

        @if (inventoryFeedback()) {
          <p class="feedback" [class.feedback--error]="inventoryFeedbackIsError()">{{ inventoryFeedback() }}</p>
        }

        <div class="inv-list">
          @for (item of filteredInventory(); track item.sku) {
            <div class="inv-row" [class.is-zero]="item.stock === 0">
              <img [src]="item.images[0]?.imageUrl" [alt]="item.sku" class="inv-thumb" />
              <div class="inv-meta">
                <strong class="inv-sku">
                  {{ item.sku }}
                  @if (item.itemKind === 'accessory') {
                    <span class="acc-badge">ACCESORIO{{ item.accessoryGroup ? ' · ' + item.accessoryGroup.toUpperCase() : '' }}</span>
                  }
                  · TALLAS: {{ formatSizes(item.sizeLabel, item.stock) }}
                </strong>
                <span class="inv-title">{{ item.title }}</span>
              </div>

              <div class="inv-controls">
                <div class="size-toggle-group" role="group" aria-label="Disponibilidad por talla">
                  <span class="size-group-label">TALLAS (CLIC PARA AGOTAR)</span>
                  <div class="size-toggle-pills">
                    @for (sz of getItemAllSizes(item); track sz) {
                      <button
                        type="button"
                        class="size-toggle-btn"
                        [class.is-available]="isSizeEnabled(item, sz)"
                        [class.is-agotada]="!isSizeEnabled(item, sz)"
                        (click)="toggleSizeAvailability(item, sz, priceInput.value)"
                        [title]="isSizeEnabled(item, sz) ? 'Talla ' + sz + ' disponible (clic para agotar)' : 'Talla ' + sz + ' agotada (clic para activar)'"
                      >
                        {{ sz }}
                      </button>
                    }
                    @if (!isClothingStandardSizes(item)) {
                      <button
                        type="button"
                        class="preset-mini-btn"
                        (click)="applyClothingSizesToItem(item, priceInput.value)"
                        title="Restablecer esta prenda a tallas de ropa XS–XXL"
                      >
                        XS-XXL
                      </button>
                    }
                    @if (isInventoryPants(item)) {
                      <button
                        type="button"
                        class="preset-mini-btn"
                        (click)="applyPantsSizesToItem(item, priceInput.value)"
                        title="Cambiar esta prenda a tallas de pantalón 28–40"
                      >
                        28-40
                      </button>
                    }
                    <input
                      #invCustomSize
                      type="text"
                      class="inv-size-input"
                      placeholder="+talla"
                      maxlength="16"
                      (keydown.enter)="$event.preventDefault(); addCustomSizeToItem(item, invCustomSize, priceInput.value)"
                    />
                    <button
                      type="button"
                      class="preset-mini-btn"
                      (click)="addCustomSizeToItem(item, invCustomSize, priceInput.value)"
                      title="Agregar talla personalizada"
                    >
                      +
                    </button>
                  </div>
                </div>

                <label class="mini-field">
                  <span>STOCK</span>
                  <input
                    #stockInput
                    type="number"
                    min="0"
                    [value]="item.stock"
                  />
                </label>
                <label class="mini-field">
                  <span>PRECIO MXN</span>
                  <input
                    #priceInput
                    type="number"
                    min="0"
                    [value]="item.priceMxn"
                  />
                </label>
                <button
                  type="button"
                  class="mini-btn"
                  (click)="saveItemChanges(item.sku, stockInput.value, priceInput.value, item.sizeLabel)"
                >
                  GUARDAR
                </button>
                <button
                  type="button"
                  class="mini-btn mini-btn--zero"
                  (click)="toggleZeroStock(item.sku, item.stock, priceInput.value, item.sizeLabel)"
                >
                  {{ item.stock === 0 ? 'ACTIVAR (1)' : 'AGOTAR (0)' }}
                </button>
                <button
                  type="button"
                  class="mini-btn mini-btn--del"
                  (click)="deletePiece(item.id, item.sku)"
                >
                  ELIMINAR
                </button>
              </div>
            </div>
          }
        </div>
      </div>
    </section>
  `,
  styles: [`
    .admin-wrap { padding-top: 2.5rem; padding-bottom: 5rem; }
    .admin-topbar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;
    }
    .admin-top-actions {
      display: flex;
      gap: 0.6rem;
      margin-bottom: 1.5rem;
    }
    .top-btn {
      padding: 0.55rem 0.9rem;
      border: 1px solid var(--border-strong);
      background: transparent;
      color: var(--text-bone);
      font-size: 0.72rem;
      letter-spacing: 0.08em;
      cursor: pointer;
    }
    .top-btn--logout {
      color: var(--text-muted);
      border-color: var(--border-subtle);
    }
    .sync-banner {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      padding: 0.85rem 1.1rem;
      margin-bottom: 1.5rem;
      border: 1px solid var(--border-strong);
      background: var(--bg-surface);
    }
    .sync-banner.is-warning {
      border-color: var(--text-bone);
      background: var(--bg-void);
    }
    .sync-info {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }
    .sync-label {
      font-size: 0.72rem;
      letter-spacing: 0.1em;
      color: var(--text-bone);
    }
    .sync-desc {
      font-size: 0.68rem;
      color: var(--text-muted);
    }
    .size-toggle-group {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }
    .size-group-label {
      font-size: 0.56rem;
      letter-spacing: 0.08em;
      color: var(--text-dim);
    }
    .size-toggle-pills {
      display: inline-flex;
      flex-wrap: wrap;
      gap: 0.3rem;
    }
    .size-toggle-btn {
      min-width: 34px;
      height: 30px;
      padding: 0 0.35rem;
      border: 1px solid var(--border-strong);
      font-family: inherit;
      font-size: 0.66rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      cursor: pointer;
      transition: background 0.12s ease, color 0.12s ease, opacity 0.12s ease;
    }
    .size-toggle-btn.is-available {
      background: var(--text-bone);
      color: var(--bg-void);
      border-color: var(--text-bone);
    }
    .size-toggle-btn.is-agotada {
      background: transparent;
      color: var(--text-dim);
      border-color: var(--border-subtle);
      text-decoration: line-through;
      opacity: 0.45;
    }
    .grid-3 {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 0.9rem;
    }
    .custom-opt-block {
      margin: 0.35rem 0 1.15rem;
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
    }
    .custom-opts-grid {
      margin-bottom: 1.15rem;
    }
    .custom-opt-field {
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      padding: 0.75rem;
      border: 1px solid var(--border-subtle);
      background: var(--bg-void);
    }
    .opt-block-label {
      font-size: 0.62rem;
      letter-spacing: 0.08em;
      color: var(--text-muted);
      text-transform: uppercase;
    }
    .opt-input-row {
      display: flex;
      gap: 0.45rem;
      align-items: stretch;
    }
    .opt-input-row input {
      flex: 1;
      min-width: 0;
    }
    .opt-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
      margin-top: 0.15rem;
    }
    .opt-chip {
      display: inline-flex;
      align-items: center;
      border: 1px solid var(--border-subtle);
      background: var(--bg-surface);
      color: var(--text-muted);
      font-size: 0.62rem;
    }
    .opt-chip.is-active {
      border-color: var(--text-bone);
      background: var(--text-bone);
      color: var(--bg-void);
    }
    .opt-chip__pick {
      background: transparent;
      border: none;
      color: inherit;
      padding: 0.25rem 0.45rem;
      cursor: pointer;
      font-size: inherit;
      letter-spacing: 0.05em;
    }
    .opt-chip__del {
      background: transparent;
      border: none;
      border-left: 1px solid currentColor;
      opacity: 0.55;
      color: inherit;
      padding: 0.2rem 0.38rem;
      cursor: pointer;
      font-size: 0.72rem;
      line-height: 1;
    }
    .opt-chip__del:hover {
      opacity: 1;
    }
    .section-sub {
      margin: 0 0 1.25rem;
      font-size: 0.82rem;
      letter-spacing: 0.12em;
      color: var(--text-bone);
    }
    .admin-card {
      padding: 1.75rem;
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-card);
    }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; }
    label {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      margin-bottom: 1rem;
      font-size: 0.72rem;
      letter-spacing: 0.06em;
      color: var(--text-muted);
    }
    input, select, textarea {
      padding: 0.65rem 0.8rem;
      background: var(--bg-void);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-sharp);
      color: var(--text-bone);
      font-size: 0.82rem;
    }
    .upload-box {
      border: 1px dashed var(--border-strong);
      padding: 1.15rem;
      margin-bottom: 1.25rem;
      background: var(--bg-void);
      display: flex;
      flex-direction: column;
      gap: 0.9rem;
    }
    .upload-title {
      font-size: 0.72rem;
      letter-spacing: 0.08em;
      color: var(--text-bone);
    }
    .file-picker {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0.9rem 1rem;
      border: 1px solid var(--text-bone);
      background: var(--text-bone);
      color: var(--bg-void);
      font-weight: 700;
      font-size: 0.74rem;
      letter-spacing: 0.1em;
      cursor: pointer;
      margin: 0;
    }
    .file-picker input { display: none; }
    .preview-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
      gap: 0.75rem;
    }
    .preview-item {
      position: relative;
      border: 1px solid var(--border-subtle);
      padding: 0.35rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.3rem;
      background: var(--bg-surface);
    }
    .preview-item img {
      width: 100%;
      aspect-ratio: 1 / 1;
      object-fit: contain;
    }
    .preview-tag { font-size: 0.62rem; color: var(--text-muted); }
    .preview-del {
      background: transparent;
      border: none;
      color: var(--text-dim);
      font-size: 0.65rem;
      cursor: pointer;
    }
    .url-fallback { margin-bottom: 0; }
    .feedback-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      margin-bottom: 1rem;
    }
    .feedback-row .feedback { margin-bottom: 0; }
    .feedback { color: var(--accent-emerald); font-size: 0.78rem; margin-bottom: 1rem; }
    .feedback--error { color: #ef4444; font-weight: 600; }
    .save-btn {
      width: 100%;
      cursor: pointer;
      padding: 0.95rem 1.5rem;
      background: var(--text-bone);
      color: var(--bg-void);
      border: none;
      font-weight: 700;
      font-size: 0.8rem;
      letter-spacing: 0.1em;
    }
    .custom-list,
    .inventory-section {
      margin-top: 2.5rem;
      border-top: 1px solid var(--border-subtle);
      padding-top: 1.5rem;
    }
    .custom-list h3,
    .inventory-section h3 {
      font-size: 0.84rem;
      letter-spacing: 0.1em;
      margin: 0 0 0.35rem;
    }
    .inv-header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      margin-bottom: 1rem;
    }
    .inv-sub {
      margin: 0;
      font-size: 0.7rem;
      color: var(--text-muted);
    }
    .inv-search {
      min-width: 240px;
      padding: 0.55rem 0.75rem;
    }
    .custom-grid,
    .inv-list { display: flex; flex-direction: column; gap: 0.65rem; }
    .custom-row,
    .inv-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.85rem;
      padding: 0.75rem;
      border: 1px solid var(--border-subtle);
      background: var(--bg-surface);
    }
    .inv-row.is-zero .inv-thumb { filter: grayscale(100%) opacity(0.45); }
    .inv-row.is-zero .inv-sku,
    .inv-row.is-zero .inv-title { text-decoration: line-through; color: var(--text-dim); }
    .custom-thumb,
    .inv-thumb { width: 52px; height: 52px; object-fit: contain; flex-shrink: 0; }
    .custom-info,
    .inv-meta { flex: 1; min-width: 180px; display: flex; flex-direction: column; gap: 0.15rem; font-size: 0.74rem; }
    .inv-title { color: var(--text-muted); font-size: 0.68rem; }
    .inv-controls {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 0.5rem;
    }
    .mini-field {
      margin: 0;
      gap: 0.2rem;
      font-size: 0.6rem;
    }
    .mini-field input {
      width: 82px;
      padding: 0.42rem 0.5rem;
      font-size: 0.75rem;
    }
    .mini-btn {
      cursor: pointer;
      padding: 0.48rem 0.75rem;
      background: var(--text-bone);
      color: var(--bg-void);
      border: 1px solid var(--text-bone);
      font-size: 0.66rem;
      font-weight: 700;
      letter-spacing: 0.08em;
    }
    .mini-btn--zero {
      background: transparent;
      color: var(--text-muted);
      border-color: var(--border-strong);
    }
    .inv-actions-top {
      display: flex;
      flex-wrap: wrap;
      gap: 0.6rem;
      align-items: center;
    }
    .mini-btn--del {
      background: transparent;
      color: var(--text-dim);
      border-color: var(--border-subtle);
    }
    .mini-btn--del:hover {
      color: var(--text-bone);
      border-color: var(--text-bone);
    }
    .bg-manager-card { margin-bottom: 1.25rem; }
    .bg-manager-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem; }
    .bg-manager-head .section-sub { margin-bottom: 0.25rem; }
    .bg-manager-body { display: flex; flex-direction: column; gap: 0.9rem; margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--border-subtle); }
    .bg-mode-pills { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    .bg-file-picker { padding: 0.65rem 0.85rem; font-size: 0.68rem; }
    .bg-slider-label { margin: 0.35rem 0 0; gap: 0.3rem; font-size: 0.62rem; }
    .bg-slider-label input[type='range'] { width: 100%; padding: 0; accent-color: var(--text-bone); }
    .bg-preview-strip { position: relative; height: 76px; border: 1px solid var(--border-strong); overflow: hidden; display: flex; align-items: center; justify-content: center; background: #0c0c10; color: #fff; }
    .bg-preview-strip.is-light-preview { background: #ececf0; color: #000; }
    .bg-preview-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .bg-preview-scrim { position: absolute; inset: 0; background: #000; }
    .bg-preview-scrim.is-light { background: #fff; }
    .bg-preview-label { position: relative; z-index: 2; font-size: 0.68rem; font-weight: 700; letter-spacing: 0.16em; }
    .create-kind-tabs { display: flex; gap: 0.5rem; margin-bottom: 1.25rem; flex-wrap: wrap; }
    .kind-tab { cursor: pointer; padding: 0.58rem 0.95rem; background: transparent; color: var(--text-muted); border: 1px solid var(--border-strong); font-size: 0.72rem; font-weight: 700; letter-spacing: 0.08em; }
    .kind-tab.is-active { background: var(--text-bone); color: var(--bg-void); border-color: var(--text-bone); }
    .accessory-group-box { margin-bottom: 1rem; }
    .acc-hint { margin: 0; font-size: 0.64rem; color: var(--text-muted); line-height: 1.4; }
    .size-preset-row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.5rem; }
    .size-presets { display: flex; flex-wrap: wrap; gap: 0.35rem; }
    .preset-btn { background: transparent; border: none; color: var(--text-muted); font-size: 0.6rem; letter-spacing: 0.06em; cursor: pointer; padding: 0.15rem 0.25rem; }
    .preset-btn:hover { color: var(--text-bone); }
    .size-chip-wrap { display: inline-flex; align-items: stretch; }
    .size-chip-del { background: var(--bg-void); color: var(--text-dim); border: 1px solid var(--border-subtle); border-left: none; padding: 0 0.32rem; font-size: 0.72rem; cursor: pointer; }
    .size-chip-del:hover { color: var(--text-bone); }
    .size-custom-add { max-width: 340px; }
    .size-custom-add input { padding: 0.42rem 0.6rem; font-size: 0.74rem; }
    .acc-badge { display: inline-block; margin-left: 0.35rem; padding: 0.1rem 0.35rem; border: 1px solid var(--border-strong); font-size: 0.56rem; letter-spacing: 0.08em; color: var(--text-bone); }
    .preset-mini-btn { height: 30px; padding: 0 0.45rem; background: transparent; color: var(--text-muted); border: 1px dashed var(--border-strong); font-size: 0.6rem; font-weight: 700; cursor: pointer; }
    .preset-mini-btn:hover { color: var(--text-bone); border-color: var(--text-bone); }
    .inv-size-input { width: 64px; height: 30px; padding: 0 0.35rem !important; font-size: 0.64rem !important; }
    .quota-strip { display: inline-block; margin-top: 0.35rem; font-size: 0.62rem; letter-spacing: 0.08em; color: var(--text-muted); }
    .quota-strip.is-warn { color: #f59e0b; font-weight: 700; }
    .quota-strip.is-full { color: #ef4444; font-weight: 700; }
    .del-btn {
      background: transparent;
      border: none;
      color: var(--text-muted);
      font-size: 0.7rem;
      cursor: pointer;
    }
    @media (max-width: 760px) {
      .grid-2, .grid-3, .grid-4 { grid-template-columns: 1fr; }
      .inv-search { width: 100%; }
    }
  `]
})
export class AdminPageComponent implements OnInit {
  protected readonly Math = Math;
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly catalogService = inject(CatalogService);
  private readonly checkoutService = inject(CheckoutService);
  protected readonly customCatalog = inject(CustomCatalogService);
  private readonly theme = inject(ThemeService);

  protected readonly categories = signal<Category[]>(FALLBACK_CATEGORIES);
  protected readonly brands = signal<Brand[]>(FALLBACK_BRANDS);
  protected readonly uploadedImages = signal<string[]>([]);
  protected readonly itemKind = signal<'garment' | 'accessory'>('garment');
  protected readonly newPieceAllSizes = signal<string[]>([...STANDARD_SIZES]);
  protected readonly newPieceAvailableSizes = signal<string[]>([...STANDARD_SIZES]);
  protected readonly saving = signal(false);
  protected readonly feedback = signal('');
  protected readonly feedbackIsError = signal(false);
  protected readonly inventoryFilter = signal('');
  protected readonly inventoryFeedback = signal('');
  protected readonly inventoryFeedbackIsError = signal(false);

  // Site background / GIF manager state
  protected readonly bgPanelOpen = signal(false);
  protected readonly bgDraftMode = signal<DocoTheme>(DEFAULT_SITE_BACKGROUND.defaultMode);
  protected readonly bgContrast = signal<'dark' | 'light'>(DEFAULT_SITE_BACKGROUND.customContrast);
  protected readonly bgOverlayOpacity = signal<number>(DEFAULT_SITE_BACKGROUND.overlayOpacity);
  protected readonly bgFeedback = signal('');
  protected readonly bgFeedbackIsError = signal(false);
  protected bgCustomUrl = '';

  protected readonly filteredInventory = computed(() => {
    const q = this.inventoryFilter().trim().toLowerCase();
    const list = this.customCatalog.allEffectiveProducts();
    if (!q) return list;
    return list.filter(
      (p) =>
        p.sku.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        (p.accessoryGroup || '').toLowerCase().includes(q)
    );
  });

  protected sku = '';
  protected title = '';
  protected description = '';
  protected priceMxn = 1450;
  protected measurements = 'Verificadas por Thedocoo';
  protected stock = 1;
  protected categoryName = 'Playeras Gráficas';
  protected brandName = 'Vintage';
  protected styleEraInput = 'Y2K';
  protected conditionInput = 'MINT 9/10';
  protected accessoryGroup = 'Cinturones';
  protected customSizeInput = '';
  protected imageUrl = '';

  ngOnInit(): void {
    // Proactively refresh Supabase JWT if nearing expiry so saves never fail unexpectedly
    this.auth.refreshSessionIfNeeded();

    const opts = this.customCatalog.adminOptions();
    if (opts.categories.length) this.categoryName = opts.categories[0];
    if (opts.brands.length) this.brandName = opts.brands[0];
    if (opts.eras.length) this.styleEraInput = opts.eras[0];
    if (opts.conditions.length) this.conditionInput = opts.conditions[0];
    if (opts.accessoryGroups.length) this.accessoryGroup = opts.accessoryGroups[0];

    const bg = opts.siteBackground || this.theme.siteBackground();
    this.bgDraftMode.set(bg.defaultMode);
    this.bgContrast.set(bg.customContrast);
    this.bgOverlayOpacity.set(bg.overlayOpacity);
    this.bgCustomUrl = bg.customUrl || '';

    this.catalogService.getCategories().subscribe((c) => {
      if (c?.length) this.categories.set(c);
    });
    this.catalogService.getBrands().subscribe((b) => {
      if (b?.length) this.brands.set(b);
    });
  }

  protected setItemKind(kind: 'garment' | 'accessory'): void {
    this.itemKind.set(kind);
    if (kind === 'accessory') {
      this.categoryName = 'Accesorios';
      const groups = this.customCatalog.adminOptions().accessoryGroups;
      if (!this.accessoryGroup && groups.length) this.accessoryGroup = groups[0];
      this.applyNewSizePreset('unitalla');
    } else {
      const cats = this.customCatalog.adminOptions().categories;
      if (this.categoryName === 'Accesorios' && cats.length) {
        this.categoryName = cats[0];
      }
      this.applyNewSizePreset('clothing');
    }
  }

  protected applyNewSizePreset(preset: 'clothing' | 'pants' | 'unitalla'): void {
    const list =
      preset === 'pants'
        ? [...PANTS_SIZES]
        : preset === 'unitalla'
          ? [...ACCESSORY_SIZES]
          : [...STANDARD_SIZES];
    this.newPieceAllSizes.set(list);
    this.newPieceAvailableSizes.set(list);
  }

  private normalizeMatchText(raw: string): string {
    return (raw || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  /**
   * Detects whether an item is pants/denim/shorts by SKU initials, category, or title.
   * Non-pants garments and accessories never show pants waist-size (28–40) controls.
   */
  protected isPantsPiece(
    sku: string,
    title: string,
    categoryName: string,
    itemKind?: 'garment' | 'accessory'
  ): boolean {
    if (itemKind === 'accessory') return false;

    const cleanSku = (sku || '').toUpperCase().trim();
    const isPantsSku = /^(DP|PT|PN|JN|JE|CG|BG|SHP|PANT|P)[-\d]/.test(cleanSku);
    if (isPantsSku) return true;

    const isNonPantsSku = /^(TS|SD|SH|JK|JV|TT|SC|VB|ZP|ACC|BLT|GOR|CD|VN|S|B|J)[-\d]/.test(cleanSku);
    if (isNonPantsSku) return false;

    const text = `${this.normalizeMatchText(categoryName)} ${this.normalizeMatchText(title)}`;
    const hasNonPantsWord = /\b(jacket|chamarra|playera|t-?shirt|sudadera|hoodie|crewneck|camisa|sobrecamisa|sueter|chaleco|gorra|cinturon|lentes|disco|vinilo)\b/.test(text);
    if (hasNonPantsWord) return false;

    return /\b(pantalon|pantalones|jeans?|pants?|cargo|trousers?|carpenter|joggers?|baggy|bermuda|shorts?|mezclilla|denim)\b/.test(text);
  }

  protected isDraftPants(): boolean {
    return this.isPantsPiece(this.sku, this.title, this.categoryName, this.itemKind());
  }

  protected isInventoryPants(item: ProductDetail): boolean {
    return this.isPantsPiece(item.sku, item.title, item.category?.name || '', item.itemKind);
  }

  protected syncDraftSizesFromMetadata(): void {
    if (this.itemKind() !== 'garment') return;
    const currentAll = this.newPieceAllSizes();
    const isExactClothing =
      currentAll.length === STANDARD_SIZES.length &&
      STANDARD_SIZES.every((s, idx) => currentAll[idx] === s);
    const isExactPants =
      currentAll.length === PANTS_SIZES.length &&
      PANTS_SIZES.every((s, idx) => currentAll[idx] === s);

    const wantsPants = this.isDraftPants();
    if (wantsPants && isExactClothing) {
      this.applyNewSizePreset('pants');
    } else if (!wantsPants && isExactPants) {
      this.applyNewSizePreset('clothing');
    }
  }

  protected toggleNewPieceSize(sz: string): void {
    this.newPieceAvailableSizes.update((curr) =>
      curr.includes(sz) ? curr.filter((s) => s !== sz) : [...curr, sz]
    );
  }

  protected removeNewPieceSize(sz: string): void {
    const nextAll = this.newPieceAllSizes().filter((s) => s !== sz);
    if (nextAll.length === 0) return;
    this.newPieceAllSizes.set(nextAll);
    this.newPieceAvailableSizes.update((curr) => curr.filter((s) => s !== sz));
  }

  protected addCustomNewPieceSize(): void {
    const clean = normalizeSizeToken(this.customSizeInput);
    if (!clean) return;
    if (!this.newPieceAllSizes().includes(clean)) {
      this.newPieceAllSizes.update((curr) => [...curr, clean]);
    }
    if (!this.newPieceAvailableSizes().includes(clean)) {
      this.newPieceAvailableSizes.update((curr) => [...curr, clean]);
    }
    this.customSizeInput = '';
  }

  protected setBgDraftMode(mode: DocoTheme): void {
    this.bgDraftMode.set(mode);
    if (mode === 'light' || mode === 'studio') {
      this.bgContrast.set('light');
    } else if (mode === 'dark' || mode === 'vapor') {
      this.bgContrast.set('dark');
    }
  }

  protected onBgUrlChanged(_url: string): void {
    // Custom GIF/image applies exclusively to the Intro screen; keep catalog theme separate
  }

  protected onBgOpacityInput(event: Event): void {
    const val = Number((event.target as HTMLInputElement).value);
    if (Number.isFinite(val)) {
      this.bgOverlayOpacity.set(Math.max(0, Math.min(0.75, val)));
    }
  }

  protected async onBgFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const mime = (file.type || '').toLowerCase();
    const isGif = mime === 'image/gif' || /\.gif$/i.test(file.name);

    if (isGif) {
      if (file.size > MAX_BG_GIF_BYTES) {
        this.bgFeedbackIsError.set(true);
        this.bgFeedback.set(
          `El GIF pesa ${(file.size / 1024).toFixed(0)} KB (máx. 900 KB para cuidar Supabase). Comprímelo o pega un enlace URL https:// de GIF (0 KB en BD).`
        );
        input.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        this.bgCustomUrl = String(reader.result || '');
        this.bgFeedbackIsError.set(false);
        this.bgFeedback.set(`GIF animado listo para la INTRO (${Math.round(file.size / 1024)} KB). Pulsa GUARDAR FONDO EN VIVO.`);
      };
      reader.onerror = () => {
        this.bgFeedbackIsError.set(true);
        this.bgFeedback.set('No se pudo leer el archivo GIF.');
      };
      reader.readAsDataURL(file);
      input.value = '';
      return;
    }

    this.bgFeedbackIsError.set(false);
    this.bgFeedback.set('Optimizando imagen de fondo...');
    const optimized = await this.compressBgImage(file);
    if (!optimized) {
      this.bgFeedbackIsError.set(true);
      this.bgFeedback.set('No se pudo procesar la imagen de fondo.');
    } else {
      this.bgCustomUrl = optimized;
      this.bgFeedbackIsError.set(false);
      this.bgFeedback.set(`Imagen de portada lista para la INTRO (${Math.round(optimized.length / 1024)} KB). Pulsa GUARDAR FONDO EN VIVO.`);
    }
    input.value = '';
  }

  protected saveSiteBackground(): void {
    if (!this.auth.isAdmin()) return;
    const rawUrl = this.bgCustomUrl.trim();
    const lowerUrl = rawUrl.toLowerCase();
    if (
      rawUrl &&
      !(
        rawUrl.startsWith('https://') ||
        rawUrl.startsWith('http://') ||
        (lowerUrl.startsWith('data:image/') && !lowerUrl.startsWith('data:image/svg')) ||
        rawUrl.startsWith('/assets/')
      )
    ) {
      this.bgFeedbackIsError.set(true);
      this.bgFeedback.set('URL de fondo no válida. Usa https://, imagen JPG/PNG/WEBP o GIF (no SVG).');
      return;
    }
    const rawMode = this.bgDraftMode();
    const safeCatalogMode: DocoTheme =
      rawMode === 'custom' ? (this.bgContrast() === 'light' ? 'light' : 'dark') : rawMode;
    this.bgDraftMode.set(safeCatalogMode);
    const cfg: SiteBackgroundConfig = {
      defaultMode: safeCatalogMode,
      customUrl: rawUrl,
      customContrast: this.bgContrast(),
      overlayOpacity: this.bgOverlayOpacity()
    };
    const nextOpts = {
      ...this.customCatalog.adminOptions(),
      siteBackground: cfg
    };
    this.bgFeedbackIsError.set(false);
    this.bgFeedback.set('Guardando fondo en vivo en Supabase...');
    this.customCatalog.saveAdminOptions(
      nextOpts,
      (synced, msg) => {
        this.bgFeedbackIsError.set(!synced);
        this.bgFeedback.set(synced ? 'Fondo publicado en vivo para todos los visitantes.' : msg);
      },
      true
    );
  }

  protected clearCustomBackground(): void {
    this.bgCustomUrl = '';
    if (this.bgDraftMode() === 'custom') {
      this.bgDraftMode.set('dark');
    }
    this.saveSiteBackground();
  }

  protected saveCustomOption(
    field: 'categories' | 'brands' | 'eras' | 'conditions' | 'accessoryGroups',
    rawValue: string
  ): void {
    if (!this.auth.isAdmin()) return;
    const clean = (rawValue || '').replace(/[<>]/g, '').trim();
    if (!clean) return;
    const current = this.customCatalog.adminOptions();
    const list = current[field];
    if (list.some((item) => item.toLowerCase() === clean.toLowerCase())) {
      this.feedbackIsError.set(false);
      this.feedback.set(`"${clean}" ya está en tus opciones guardadas.`);
      return;
    }
    const next = { ...current, [field]: [...list, clean] };
    this.customCatalog.saveAdminOptions(next, (synced, msg) => {
      this.feedbackIsError.set(!synced);
      this.feedback.set(synced ? `Opción "${clean}" guardada. ${msg}` : msg);
    });
  }

  protected removeCustomOption(
    field: 'categories' | 'brands' | 'eras' | 'conditions' | 'accessoryGroups',
    value: string
  ): void {
    if (!this.auth.isAdmin()) return;
    const current = this.customCatalog.adminOptions();
    const nextList = current[field].filter((item) => item !== value);
    if (nextList.length === 0) {
      this.feedbackIsError.set(true);
      this.feedback.set('Debe quedar al menos una opción en cada lista.');
      return;
    }
    const next = { ...current, [field]: nextList };
    this.customCatalog.saveAdminOptions(next, (synced, msg) => {
      this.feedbackIsError.set(!synced);
      this.feedback.set(synced ? `Opción "${value}" quitada. ${msg}` : msg);
    });
  }

  protected async onFilesSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    if (!files.length) return;

    const currentCount = this.uploadedImages().length;
    const remainingSlots = Math.max(0, MAX_PHOTOS_PER_ITEM - currentCount);
    if (remainingSlots === 0) {
      this.feedbackIsError.set(true);
      this.feedback.set(`Máximo ${MAX_PHOTOS_PER_ITEM} fotos por prenda. Quita alguna con [X] antes de agregar más.`);
      input.value = '';
      return;
    }

    const toProcess = files.slice(0, remainingSlots);
    this.feedbackIsError.set(false);
    this.feedback.set(`Optimizando ${toProcess.length} foto(s)...`);

    const compressed: string[] = [];
    const failedReasons: string[] = [];

    for (const file of toProcess) {
      const mime = (file.type || '').toLowerCase();
      if (mime.includes('svg') || /\.svgz?$/i.test(file.name)) {
        failedReasons.push(`${file.name}: por seguridad no se permiten archivos SVG.`);
        continue;
      }
      const validType = mime ? ALLOWED_IMAGE_TYPES.has(mime) : ALLOWED_IMAGE_EXT.test(file.name);
      if (!validType) {
        failedReasons.push(`${file.name}: formato no soportado (usa JPG, PNG, WEBP o AVIF).`);
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        failedReasons.push(`${file.name}: supera el máximo de 30 MB.`);
        continue;
      }
      const isDetailSlot = currentCount + compressed.length >= 1;
      const dataUrl = await this.compressImage(file, isDetailSlot);
      if (dataUrl) {
        compressed.push(dataUrl);
      } else {
        const isHeic = mime.includes('heic') || mime.includes('heif') || /\.hei[cf]$/i.test(file.name);
        failedReasons.push(
          isHeic
            ? `${file.name}: este navegador no puede leer HEIC. Guárdala como JPG o PNG e intenta de nuevo.`
            : `${file.name}: no se pudo procesar la imagen. Intenta guardarla como JPG o PNG.`
        );
      }
    }

    if (compressed.length > 0) {
      this.uploadedImages.update((prev) => [...prev, ...compressed]);
      const totalKb = Math.round(
        this.uploadedImages().reduce((sum, u) => sum + u.length, 0) / 1024
      );
      if (failedReasons.length > 0) {
        this.feedbackIsError.set(true);
        this.feedback.set(
          `${compressed.length} foto(s) listas (${totalKb} KB), pero falló: ${failedReasons.join(' ')}`
        );
      } else {
        this.feedbackIsError.set(false);
        this.feedback.set(
          `${compressed.length} foto(s) optimizadas y listas (${totalKb} KB total) para publicar.`
        );
      }
    } else if (failedReasons.length > 0) {
      this.feedbackIsError.set(true);
      this.feedback.set(`No se pudo cargar la foto: ${failedReasons.join(' ')}`);
    } else {
      this.feedbackIsError.set(true);
      this.feedback.set('No se pudo procesar ninguna imagen seleccionada.');
    }

    input.value = '';
  }

  protected removeUploadedImage(index: number): void {
    this.uploadedImages.update((prev) => prev.filter((_, i) => i !== index));
  }

  protected formatSizes(sizeLabel: string, stock: number): string {
    return formatSizesSummary(sizeLabel, stock);
  }

  protected getItemAllSizes(item: ProductDetail): string[] {
    return parseSizeOptions(item.sizeLabel, item.stock).allSizes;
  }

  protected isSizeEnabled(item: ProductDetail, sz: string): boolean {
    return parseAvailableSizes(item.sizeLabel, item.stock).includes(sz);
  }

  protected toggleSizeAvailability(item: ProductDetail, sz: string, rawPrice: string): void {
    if (!this.auth.isAdmin()) return;
    const parsed = parseSizeOptions(item.sizeLabel, item.stock);
    const exists = parsed.availableSizes.includes(sz);
    const nextAvail = exists
      ? parsed.availableSizes.filter((s) => s !== sz)
      : [...parsed.availableSizes, sz];

    const encoded = encodeSizeOptions(parsed.allSizes, nextAvail);
    const priceMxn = Math.max(0, Number(rawPrice) || item.priceMxn || 0);
    const nextStock = nextAvail.length === 0 ? 0 : item.stock === 0 ? 1 : item.stock;

    this.inventoryFeedbackIsError.set(false);
    this.inventoryFeedback.set(
      exists
        ? `Marcando talla ${sz} de ${item.sku} como AGOTADA en Supabase...`
        : `Activando talla ${sz} de ${item.sku} en Supabase...`
    );

    this.customCatalog.setOverride(
      item.sku,
      { stock: nextStock, priceMxn, sizeLabel: encoded },
      (synced, msg) => {
        this.inventoryFeedbackIsError.set(!synced);
        this.inventoryFeedback.set(msg);
      }
    );
  }

  protected isClothingStandardSizes(item: ProductDetail): boolean {
    const all = this.getItemAllSizes(item);
    return all.length === STANDARD_SIZES.length && STANDARD_SIZES.every((s, idx) => all[idx] === s);
  }

  protected applyClothingSizesToItem(item: ProductDetail, rawPrice: string): void {
    if (!this.auth.isAdmin()) return;
    const encoded = encodeSizeOptions(STANDARD_SIZES, STANDARD_SIZES);
    const priceMxn = Math.max(0, Number(rawPrice) || item.priceMxn || 0);
    const nextStock = item.stock === 0 ? 1 : item.stock;
    this.inventoryFeedbackIsError.set(false);
    this.inventoryFeedback.set(`Restableciendo tallas de ropa XS–XXL en ${item.sku}...`);
    this.customCatalog.setOverride(
      item.sku,
      { stock: nextStock, priceMxn, sizeLabel: encoded },
      (synced, msg) => {
        this.inventoryFeedbackIsError.set(!synced);
        this.inventoryFeedback.set(msg);
      }
    );
  }

  protected applyPantsSizesToItem(item: ProductDetail, rawPrice: string): void {
    if (!this.auth.isAdmin()) return;
    const encoded = encodeSizeOptions(PANTS_SIZES, PANTS_SIZES);
    const priceMxn = Math.max(0, Number(rawPrice) || item.priceMxn || 0);
    const nextStock = item.stock === 0 ? 1 : item.stock;
    this.inventoryFeedbackIsError.set(false);
    this.inventoryFeedback.set(`Asignando tallas de pantalón 28–40 a ${item.sku}...`);
    this.customCatalog.setOverride(
      item.sku,
      { stock: nextStock, priceMxn, sizeLabel: encoded },
      (synced, msg) => {
        this.inventoryFeedbackIsError.set(!synced);
        this.inventoryFeedback.set(msg);
      }
    );
  }

  protected addCustomSizeToItem(item: ProductDetail, inputEl: HTMLInputElement, rawPrice: string): void {
    if (!this.auth.isAdmin()) return;
    const clean = normalizeSizeToken(inputEl.value);
    if (!clean) return;
    const parsed = parseSizeOptions(item.sizeLabel, item.stock);
    const nextAll = parsed.allSizes.includes(clean) ? parsed.allSizes : [...parsed.allSizes, clean];
    const nextAvail = parsed.availableSizes.includes(clean)
      ? parsed.availableSizes
      : [...parsed.availableSizes, clean];
    const encoded = encodeSizeOptions(nextAll, nextAvail);
    const priceMxn = Math.max(0, Number(rawPrice) || item.priceMxn || 0);
    const nextStock = item.stock === 0 ? 1 : item.stock;
    inputEl.value = '';
    this.inventoryFeedbackIsError.set(false);
    this.inventoryFeedback.set(`Agregando talla ${clean} a ${item.sku}...`);
    this.customCatalog.setOverride(
      item.sku,
      { stock: nextStock, priceMxn, sizeLabel: encoded },
      (synced, msg) => {
        this.inventoryFeedbackIsError.set(!synced);
        this.inventoryFeedback.set(msg);
      }
    );
  }

  protected saveItemChanges(sku: string, rawStock: string, rawPrice: string, currentSizeLabel: string): void {
    if (!this.auth.isAdmin()) return;
    const stock = Math.max(0, Number(rawStock) || 0);
    const priceMxn = Math.max(0, Number(rawPrice) || 0);
    const sizeLabel = currentSizeLabel || encodeAvailableSizes(STANDARD_SIZES);
    this.inventoryFeedbackIsError.set(false);
    this.inventoryFeedback.set(`Guardando ${sku} en Supabase...`);
    this.customCatalog.setOverride(sku, { stock, priceMxn, sizeLabel }, (synced, msg) => {
      this.inventoryFeedbackIsError.set(!synced);
      this.inventoryFeedback.set(msg);
    });
  }

  protected toggleZeroStock(sku: string, currentStock: number, rawPrice: string, currentSizeLabel: string): void {
    if (!this.auth.isAdmin()) return;
    const nextStock = currentStock === 0 ? 1 : 0;
    const priceMxn = Math.max(0, Number(rawPrice) || 0);
    const parsed = parseSizeOptions(currentSizeLabel, 1);
    const nextSizeLabel =
      nextStock === 0
        ? encodeSizeOptions(parsed.allSizes, [])
        : parsed.availableSizes.length > 0
          ? encodeSizeOptions(parsed.allSizes, parsed.availableSizes)
          : encodeSizeOptions(parsed.allSizes, parsed.allSizes);
    this.inventoryFeedbackIsError.set(false);
    this.inventoryFeedback.set(
      nextStock === 0 ? `Marcando ${sku} como AGOTADO en Supabase...` : `Reactivando ${sku} en Supabase...`
    );
    this.customCatalog.setOverride(sku, { stock: nextStock, priceMxn, sizeLabel: nextSizeLabel }, (synced, msg) => {
      this.inventoryFeedbackIsError.set(!synced);
      this.inventoryFeedback.set(msg);
    });
  }

  protected deletePiece(id: number, sku: string): void {
    if (!this.auth.isAdmin()) return;
    this.inventoryFeedbackIsError.set(false);
    this.inventoryFeedback.set(`Eliminando ${sku} del catálogo público...`);
    this.customCatalog.removeProductBySkuOrId(id, sku, (synced, msg) => {
      this.inventoryFeedbackIsError.set(!synced);
      this.inventoryFeedback.set(msg);
    });
  }

  protected restoreDeleted(): void {
    if (!this.auth.isAdmin()) return;
    this.inventoryFeedbackIsError.set(false);
    this.inventoryFeedback.set('Restaurando prendas en Supabase...');
    this.customCatalog.restoreAllHidden((synced, msg) => {
      this.inventoryFeedbackIsError.set(!synced);
      this.inventoryFeedback.set(msg);
    });
  }

  protected refreshFromServer(): void {
    this.inventoryFeedbackIsError.set(false);
    this.inventoryFeedback.set('Actualizando inventario desde Supabase...');
    this.customCatalog.syncFromServer(true);
  }

  protected reconnectAdmin(): void {
    this.auth.logout();
    this.router.navigateByUrl('/auth');
  }

  protected createPiece(): void {
    if (!this.auth.isAdmin() || this.saving()) return;

    const sanitize = (s: string) => (s || '').replace(/[<>]/g, '').trim();
    const cleanSku = sanitize(this.sku)
      .toUpperCase()
      .replace(/\s+/g, '-')
      .replace(/[^A-Z0-9_-]/g, '');
    const cleanTitle = sanitize(this.title);

    if (!cleanSku) {
      this.feedbackIsError.set(true);
      this.feedback.set('Escribe un código SKU único (ej. MERCH-01 o TS-036) antes de publicar.');
      return;
    }
    if (!cleanTitle) {
      this.feedbackIsError.set(true);
      this.feedback.set('Escribe el título de la prenda o merch antes de publicar.');
      return;
    }

    const existingCustomSku = this.customCatalog.customProducts().some((p) => p.sku === cleanSku);
    if (!existingCustomSku && this.customCatalog.customItemCount() >= MAX_CUSTOM_ITEMS) {
      this.feedbackIsError.set(true);
      this.feedback.set(
        `Límite seguro de base de datos alcanzado (${MAX_CUSTOM_ITEMS} piezas subidas). Elimina piezas antiguas o vendidas antes de publicar una nueva.`
      );
      return;
    }

    const photos = [...this.uploadedImages()];
    if (photos.length === 0 && this.imageUrl.trim()) {
      const rawImgUrl = this.imageUrl.trim();
      const lowerImg = rawImgUrl.toLowerCase();
      const isSafeImg =
        rawImgUrl.startsWith('https://') ||
        rawImgUrl.startsWith('http://') ||
        rawImgUrl.startsWith('/assets/') ||
        (lowerImg.startsWith('data:image/') && !lowerImg.startsWith('data:image/svg'));
      if (!isSafeImg) {
        this.feedbackIsError.set(true);
        this.feedback.set('URL de imagen no válida. Usa https://, /assets/ o sube la foto directamente.');
        return;
      }
      photos.push(rawImgUrl);
    }
    if (photos.length === 0) {
      this.feedbackIsError.set(true);
      this.feedback.set('Selecciona al menos una foto o pega una URL de imagen.');
      return;
    }

    this.saving.set(true);
    this.feedbackIsError.set(false);
    this.feedback.set(`Publicando ${cleanSku} en Supabase...`);

    const toSlug = (s: string) =>
      s
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'custom';

    const cleanCatName = sanitize(this.categoryName) || 'Catálogo';
    const cleanBrandName = sanitize(this.brandName) || 'Thedocoo';
    const cleanEra = sanitize(this.styleEraInput).toUpperCase() || 'ARCHIVE';
    const cleanCondition = sanitize(this.conditionInput).toUpperCase() || 'MINT 9/10';
    const cleanDesc = sanitize(this.description);
    const slug = `${toSlug(cleanTitle)}-${cleanSku.toLowerCase()}`;

    const currentOpts = this.customCatalog.adminOptions();
    const ensureOpt = (arr: string[], val: string) =>
      arr.some((x) => x.toLowerCase() === val.toLowerCase()) ? arr : [...arr, val];
    const cleanAccGroup = this.itemKind() === 'accessory' ? sanitize(this.accessoryGroup) : '';
    const nextOpts = {
      ...currentOpts,
      categories: ensureOpt(currentOpts.categories, cleanCatName),
      brands: ensureOpt(currentOpts.brands, cleanBrandName),
      eras: ensureOpt(currentOpts.eras, cleanEra),
      conditions: ensureOpt(currentOpts.conditions, cleanCondition),
      accessoryGroups: cleanAccGroup
        ? ensureOpt(currentOpts.accessoryGroups, cleanAccGroup)
        : currentOpts.accessoryGroups
    };
    const optionsChanged = JSON.stringify(nextOpts) !== JSON.stringify(currentOpts);

    const existingCat = FALLBACK_CATEGORIES.find(
      (c) => c.name.toLowerCase() === cleanCatName.toLowerCase() || c.slug === toSlug(cleanCatName)
    );
    const cat: Category = existingCat || {
      id: Date.now() % 100000,
      name: cleanCatName,
      slug: toSlug(cleanCatName),
      description: cleanCatName,
      imageUrl: null,
      displayOrder: 99
    };

    const existingBrand = FALLBACK_BRANDS.find(
      (b) => b.name.toLowerCase() === cleanBrandName.toLowerCase() || b.slug === toSlug(cleanBrandName)
    );
    const br: Brand = existingBrand || {
      id: (Date.now() % 100000) + 1,
      name: cleanBrandName,
      slug: toSlug(cleanBrandName),
      originCountry: 'MX',
      featured: true
    };

    const images: ProductImage[] = photos.map((url, idx) => ({
      imageUrl: url,
      altText:
        idx === 0
          ? `Frente ${cleanTitle}`
          : idx === 1
            ? `Espalda ${cleanTitle}`
            : `Detalle ${idx} ${cleanTitle}`,
      sortOrder: idx,
      primaryImage: idx === 0
    }));

    const allSizes = this.newPieceAllSizes();
    const availSizes = this.newPieceAvailableSizes().filter((s) => allSizes.includes(s));
    const encodedSizes = encodeSizeOptions(allSizes, availSizes);
    const computedStock = availSizes.length === 0 ? 0 : Math.max(0, Number(this.stock) || 0);

    this.saving.set(true);
    this.feedbackIsError.set(false);
    this.feedback.set(`Publicando ${cleanSku} en Supabase...`);
    void this.buildGridThumb(photos[0]).then((gridThumbUrl) => {
      const newProduct: ProductDetail = {
        id: Date.now(),
        sku: cleanSku,
        title: cleanTitle,
        slug,
        description: cleanDesc,
        priceMxn: Math.max(0, Number(this.priceMxn) || 0),
        compareAtPriceMxn: null,
        sizeLabel: encodedSizes,
        measurements: sanitize(this.measurements) || 'Verificadas por Thedocoo',
        styleEra: cleanEra as StyleEra,
        conditionGrade: cleanCondition as GarmentCondition,
        stock: computedStock,
        dropTag: 'NEW DROP',
        featured: true,
        category: cat,
        brand: br,
        images,
        itemKind: this.itemKind(),
        accessoryGroup: cleanAccGroup || null,
        gridThumbUrl
      };

      const payloadBytes = JSON.stringify(newProduct).length;
      if (payloadBytes > MAX_ITEM_PAYLOAD_BYTES) {
        this.saving.set(false);
        this.feedbackIsError.set(true);
        this.feedback.set(
          `Esta publicación pesa ${Math.round(payloadBytes / 1024)} KB (máx. ${Math.round(MAX_ITEM_PAYLOAD_BYTES / 1024)} KB para cuidar la velocidad y Supabase). Quita 1 foto e intenta de nuevo.`
        );
        return;
      }

      this.customCatalog.addProduct(newProduct, (synced, msg) => {
        this.saving.set(false);
        this.feedbackIsError.set(!synced);
        this.feedback.set(msg);

        if (synced) {
          // Only clear the form once Supabase confirms the item is permanently stored
          this.sku = '';
          this.title = '';
          this.description = '';
          this.imageUrl = '';
          this.customSizeInput = '';
          this.uploadedImages.set([]);
          this.applyNewSizePreset(this.itemKind() === 'accessory' ? 'unitalla' : 'clothing');

          // Save any newly typed custom options sequentially after the item write succeeds
          if (optionsChanged) {
            this.customCatalog.saveAdminOptions(nextOpts);
          }
        }
      });
    });
  }

  private compressBgImage(file: File): Promise<string | null> {
    return new Promise((resolve) => {
      const objectUrl = URL.createObjectURL(file);
      const cleanup = () => {
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {
          // Ignore revoke error
        }
      };
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1280;
          const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
          const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
          const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            cleanup();
            resolve(null);
            return;
          }
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, w, h);
          cleanup();
          let url = canvas.toDataURL('image/webp', 0.8);
          if (!url.startsWith('data:image/webp') || url.length > 260_000) {
            url = canvas.toDataURL('image/jpeg', 0.78);
          }
          resolve(url);
        } catch {
          cleanup();
          resolve(null);
        }
      };
      img.onerror = () => {
        cleanup();
        resolve(null);
      };
      img.src = objectUrl;
    });
  }

  protected logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/');
  }

  /**
   * Normalizes every admin-uploaded photo (PC, Android, Safari MacBook, iPhone) using
   * memory-safe ObjectURL decoding:
   * - Opaque photos (merch mockups, studio JPGs, solid backgrounds): resized cleanly to
   *   max 800px and encoded as crisp JPEG (~40-85 KB) on ALL browsers including Safari.
   * - Transparent cutouts: trimmed of excess margins, centered on a 760x760 transparent
   *   square at 74% fill (exact archive scale), and encoded as native WebP (~40-85 KB)
   *   or quantized alpha PNG-8 via upng-js (~80-150 KB on Safari/iOS).
   */
  private buildGridThumb(srcUrl: string): Promise<string | null> {
    return new Promise((resolve) => {
      if (!srcUrl || (!srcUrl.startsWith('data:image/') && !srcUrl.startsWith('blob:'))) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = async () => {
        try {
          const size = 380;
          const scale = Math.min(1, size / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
          const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
          const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, w, h);

          if (srcUrl.startsWith('data:image/jpeg')) {
            resolve(canvas.toDataURL('image/jpeg', 0.74));
            return;
          }
          const webp = canvas.toDataURL('image/webp', 0.76);
          if (webp.startsWith('data:image/webp')) {
            resolve(webp);
            return;
          }
          // Safari / iOS: compact 360px 96-color PNG-8 thumbnail (~14-24 KB)
          const smallCanvas = document.createElement('canvas');
          const sScale = Math.min(1, 360 / Math.max(w, h));
          smallCanvas.width = Math.max(1, Math.round(w * sScale));
          smallCanvas.height = Math.max(1, Math.round(h * sScale));
          const sCtx = smallCanvas.getContext('2d');
          if (sCtx) {
            sCtx.imageSmoothingEnabled = true;
            sCtx.imageSmoothingQuality = 'high';
            sCtx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
            const compactPng = await this.encodeCompactAlphaPng(smallCanvas, 96);
            resolve(compactPng || null);
            return;
          }
          const compactPng = await this.encodeCompactAlphaPng(canvas, 96);
          resolve(compactPng || null);
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = srcUrl;
    });
  }

  private compressImage(file: File, isDetailSlot = false): Promise<string | null> {
    return new Promise((resolve) => {
      const objectUrl = URL.createObjectURL(file);
      const cleanup = () => {
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {
          // Ignore revoke failure
        }
      };

      const img = new Image();
      img.onload = async () => {
        try {
          const srcW = img.naturalWidth || img.width;
          const srcH = img.naturalHeight || img.height;
          if (!srcW || !srcH) {
            cleanup();
            resolve(null);
            return;
          }

          // 1. Draw onto probe canvas (max 840px) to inspect alpha & trim empty margins
          const probeScale = Math.min(1, 840 / Math.max(srcW, srcH));
          const probeW = Math.max(1, Math.round(srcW * probeScale));
          const probeH = Math.max(1, Math.round(srcH * probeScale));
          const probeCanvas = document.createElement('canvas');
          probeCanvas.width = probeW;
          probeCanvas.height = probeH;
          const probeCtx = probeCanvas.getContext('2d');
          if (!probeCtx) {
            cleanup();
            resolve(null);
            return;
          }
          probeCtx.imageSmoothingEnabled = true;
          probeCtx.imageSmoothingQuality = 'high';
          probeCtx.drawImage(img, 0, 0, probeW, probeH);
          cleanup();

          let minX = 0;
          let minY = 0;
          let maxX = probeW - 1;
          let maxY = probeH - 1;
          let hasTransparency = false;

          try {
            const imgData = probeCtx.getImageData(0, 0, probeW, probeH).data;
            let foundMinX = probeW;
            let foundMinY = probeH;
            let foundMaxX = 0;
            let foundMaxY = 0;
            for (let y = 0; y < probeH; y += 2) {
              for (let x = 0; x < probeW; x += 2) {
                const alpha = imgData[(y * probeW + x) * 4 + 3];
                if (alpha < 245) hasTransparency = true;
                if (alpha > 16) {
                  if (x < foundMinX) foundMinX = x;
                  if (x > foundMaxX) foundMaxX = x;
                  if (y < foundMinY) foundMinY = y;
                  if (y > foundMaxY) foundMaxY = y;
                }
              }
            }
            if (hasTransparency && foundMaxX > foundMinX && foundMaxY > foundMinY) {
              minX = foundMinX;
              minY = foundMinY;
              maxX = foundMaxX;
              maxY = foundMaxY;
            }
          } catch {
            // Keep full bounds if getImageData fails
          }

          // 2A. Opaque photo: adaptive JPEG stepping 0.80 -> 0.72 -> 0.64 to hit tight byte budget
          if (!hasTransparency) {
            const maxDim = isDetailSlot ? 640 : 720;
            const maxChars = isDetailSlot ? 95_000 * 1.35 : 120_000 * 1.35;
            const scale = Math.min(1, maxDim / Math.max(probeW, probeH));
            const outW = Math.max(1, Math.round(probeW * scale));
            const outH = Math.max(1, Math.round(probeH * scale));
            const jpgCanvas = document.createElement('canvas');
            jpgCanvas.width = outW;
            jpgCanvas.height = outH;
            const jpgCtx = jpgCanvas.getContext('2d');
            if (!jpgCtx) {
              resolve(null);
              return;
            }
            jpgCtx.imageSmoothingEnabled = true;
            jpgCtx.imageSmoothingQuality = 'high';
            jpgCtx.drawImage(probeCanvas, 0, 0, outW, outH);

            let jpgUrl = jpgCanvas.toDataURL('image/jpeg', 0.8);
            for (const q of [0.72, 0.64]) {
              if (jpgUrl.length <= maxChars) break;
              jpgUrl = jpgCanvas.toDataURL('image/jpeg', q);
            }
            resolve(jpgUrl);
            return;
          }

          // 2B. Transparent cutout: normalize onto square transparent canvas at 74% fill (matches archive cutouts 1:1)
          const cropW = Math.max(1, maxX - minX + 1);
          const cropH = Math.max(1, maxY - minY + 1);

          const renderNormalized = (canvasSize: number): HTMLCanvasElement | null => {
            const innerMax = Math.round(canvasSize * 0.74);
            const fitScale = Math.min(innerMax / cropW, innerMax / cropH);
            const drawW = Math.max(1, Math.round(cropW * fitScale));
            const drawH = Math.max(1, Math.round(cropH * fitScale));
            const offsetX = Math.round((canvasSize - drawW) / 2);
            const offsetY = Math.round((canvasSize - drawH) / 2);

            const outCanvas = document.createElement('canvas');
            outCanvas.width = canvasSize;
            outCanvas.height = canvasSize;
            const outCtx = outCanvas.getContext('2d');
            if (!outCtx) return null;
            outCtx.imageSmoothingEnabled = true;
            outCtx.imageSmoothingQuality = 'high';
            outCtx.drawImage(probeCanvas, minX, minY, cropW, cropH, offsetX, offsetY, drawW, drawH);
            return outCanvas;
          };

          const targetCanvasSize = isDetailSlot ? 640 : 720;
          const outCanvas = renderNormalized(targetCanvasSize);
          if (!outCanvas) {
            resolve(null);
            return;
          }

          // Adaptive native WebP (Chrome/Firefox/Edge/Android: sharp & ~25-95 KB)
          const maxWebpChars = isDetailSlot ? 95_000 * 1.35 : 125_000 * 1.35;
          let webpUrl = outCanvas.toDataURL('image/webp', 0.8);
          if (webpUrl.startsWith('data:image/webp')) {
            for (const q of [0.72, 0.64]) {
              if (webpUrl.length <= maxWebpChars) break;
              webpUrl = outCanvas.toDataURL('image/webp', q);
            }
            resolve(webpUrl);
            return;
          }

          // Adaptive Safari / iOS fallback via quantized PNG-8 with full alpha
          const primarySize = isDetailSlot ? 580 : 680;
          const primaryColors = isDetailSlot ? 128 : 160;
          const primaryLimit = isDetailSlot ? 135_000 : 165_000;
          const primaryCanvas = renderNormalized(primarySize);
          const encodedPng = primaryCanvas ? await this.encodeCompactAlphaPng(primaryCanvas, primaryColors) : null;
          if (encodedPng && encodedPng.length <= primaryLimit) {
            resolve(encodedPng);
            return;
          }

          const stepDownSize = isDetailSlot ? 520 : 580;
          const stepDownColors = isDetailSlot ? 96 : 128;
          const smallerCanvas = renderNormalized(stepDownSize);
          if (smallerCanvas) {
            const compactPng = await this.encodeCompactAlphaPng(smallerCanvas, stepDownColors);
            if (compactPng) {
              resolve(compactPng);
              return;
            }
          }

          resolve(encodedPng || outCanvas.toDataURL('image/png'));
        } catch {
          cleanup();
          resolve(null);
        }
      };
      img.onerror = () => {
        cleanup();
        resolve(null);
      };
      img.src = objectUrl;
    });
  }

  private async encodeCompactAlphaPng(canvas: HTMLCanvasElement, colors: number): Promise<string | null> {
    try {
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data.buffer;
      const mod = (await import('upng-js')) as unknown as {
        encode?: (imgs: ArrayBuffer[], w: number, h: number, cnum: number) => ArrayBuffer;
        default?: { encode?: (imgs: ArrayBuffer[], w: number, h: number, cnum: number) => ArrayBuffer };
      };
      const encodeFn = mod.encode || mod.default?.encode;
      if (!encodeFn) return null;
      const pngBuffer = encodeFn([rgba], canvas.width, canvas.height, colors);
      const bytes = new Uint8Array(pngBuffer);
      let binary = '';
      const chunk = 0x8000;
      for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
      }
      return `data:image/png;base64,${btoa(binary)}`;
    } catch {
      return null;
    }
  }
}
