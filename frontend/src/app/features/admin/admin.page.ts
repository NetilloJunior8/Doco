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
  STANDARD_SIZES,
  StandardSize,
  encodeAvailableSizes,
  formatSizesSummary,
  parseAvailableSizes
} from '../../core/utils/size-availability';
import { DocoSectionHeaderComponent } from '../../shared/components/doco-section-header.component';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif'
]);
const MAX_IMAGE_BYTES = 30 * 1024 * 1024; // 30 MB high-res desktop & studio photos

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

      <form class="admin-card" (ngSubmit)="createPiece()">
        <h2 class="section-sub font-mono">+ AGREGAR NUEVA PRENDA</h2>

        <div class="grid-2">
          <label class="font-mono">
            <span>SKU ÚNICO (EJ. TS-031, S-009, SH-011)</span>
            <input type="text" [(ngModel)]="sku" name="sku" placeholder="TS-031" maxlength="24" required />
          </label>
          <label class="font-mono">
            <span>TÍTULO DE LA PIEZA</span>
            <input type="text" [(ngModel)]="title" name="title" placeholder="Playera Vintage..." maxlength="150" required />
          </label>
        </div>

        <label class="font-mono">
          <span>DESCRIPCIÓN</span>
          <textarea [(ngModel)]="description" name="description" rows="2" placeholder="Detalles de la prenda, estado, gráficos..." maxlength="500" required></textarea>
        </label>

        <div class="grid-4">
          <label class="font-mono">
            <span>PRECIO MXN</span>
            <input type="number" [(ngModel)]="priceMxn" name="priceMxn" min="0" required />
          </label>
          <label class="font-mono">
            <span>TALLA</span>
            <input type="text" [(ngModel)]="sizeLabel" name="sizeLabel" placeholder="L / XL / M" maxlength="16" required />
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

        <div class="grid-4">
          <label class="font-mono">
            <span>CATEGORÍA</span>
            <select [(ngModel)]="categoryId" name="categoryId" required>
              @for (c of categories(); track c.id) {
                <option [ngValue]="c.id">{{ c.name }}</option>
              }
            </select>
          </label>
          <label class="font-mono">
            <span>MARCA</span>
            <select [(ngModel)]="brandId" name="brandId" required>
              @for (b of brands(); track b.id) {
                <option [ngValue]="b.id">{{ b.name }}</option>
              }
            </select>
          </label>
          <label class="font-mono">
            <span>ERA / ESTILO</span>
            <select [(ngModel)]="styleEra" name="styleEra">
              <option value="VINTAGE">VINTAGE</option>
              <option value="STREETWEAR">STREETWEAR</option>
              <option value="Y2K">Y2K</option>
              <option value="WORKWEAR">WORKWEAR</option>
              <option value="ARCHIVE">ARCHIVE</option>
            </select>
          </label>
          <label class="font-mono">
            <span>CONDICIÓN</span>
            <select [(ngModel)]="conditionGrade" name="conditionGrade">
              <option value="MINT_9_10">MINT 9/10</option>
              <option value="VINTAGE_8_10">VINTAGE 8/10</option>
              <option value="DEADSTOCK">DEADSTOCK</option>
              <option value="DISTRESSED">DISTRESSED</option>
            </select>
          </label>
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
          <p class="feedback font-mono">{{ feedback() }}</p>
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
          <p class="feedback">{{ inventoryFeedback() }}</p>
        }

        <div class="inv-list">
          @for (item of filteredInventory(); track item.sku) {
            <div class="inv-row" [class.is-zero]="item.stock === 0">
              <img [src]="item.images[0]?.imageUrl" [alt]="item.sku" class="inv-thumb" />
              <div class="inv-meta">
                <strong class="inv-sku">{{ item.sku }} · TALLAS: {{ formatSizes(item.sizeLabel, item.stock) }}</strong>
                <span class="inv-title">{{ item.title }}</span>
              </div>

              <div class="inv-controls">
                <div class="size-toggle-group" role="group" aria-label="Disponibilidad por talla">
                  <span class="size-group-label">TALLAS (CLIC PARA AGOTAR)</span>
                  <div class="size-toggle-pills">
                    @for (sz of standardSizes; track sz) {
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
      gap: 0.3rem;
    }
    .size-toggle-btn {
      width: 34px;
      height: 30px;
      padding: 0;
      border: 1px solid var(--border-strong);
      font-family: inherit;
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.06em;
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
    .feedback { color: var(--accent-emerald); font-size: 0.78rem; margin-bottom: 1rem; }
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
    .del-btn {
      background: transparent;
      border: none;
      color: var(--text-muted);
      font-size: 0.7rem;
      cursor: pointer;
    }
    @media (max-width: 760px) {
      .grid-2, .grid-4 { grid-template-columns: 1fr; }
      .inv-search { width: 100%; }
    }
  `]
})
export class AdminPageComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly catalogService = inject(CatalogService);
  private readonly checkoutService = inject(CheckoutService);
  protected readonly customCatalog = inject(CustomCatalogService);

  protected readonly categories = signal<Category[]>(FALLBACK_CATEGORIES);
  protected readonly brands = signal<Brand[]>(FALLBACK_BRANDS);
  protected readonly uploadedImages = signal<string[]>([]);
  protected readonly saving = signal(false);
  protected readonly feedback = signal('');
  protected readonly inventoryFilter = signal('');
  protected readonly inventoryFeedback = signal('');

  protected readonly filteredInventory = computed(() => {
    const q = this.inventoryFilter().trim().toLowerCase();
    const list = this.customCatalog.allEffectiveProducts();
    if (!q) return list;
    return list.filter(
      (p) => p.sku.toLowerCase().includes(q) || p.title.toLowerCase().includes(q)
    );
  });

  protected sku = '';
  protected title = '';
  protected description = '';
  protected priceMxn = 1450;
  protected sizeLabel = 'L';
  protected measurements = 'Verificadas por Thedocoo';
  protected stock = 1;
  protected categoryId = 1;
  protected brandId = 1;
  protected styleEra: StyleEra = 'Y2K';
  protected conditionGrade: GarmentCondition = 'MINT_9_10';
  protected imageUrl = '';

  ngOnInit(): void {
    this.catalogService.getCategories().subscribe((c) => {
      if (c?.length) {
        this.categories.set(c);
        this.categoryId = c[0].id;
      }
    });
    this.catalogService.getBrands().subscribe((b) => {
      if (b?.length) {
        this.brands.set(b);
        this.brandId = b[0].id;
      }
    });
  }

  protected async onFilesSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    if (!files.length) return;

    const compressed: string[] = [];
    for (const file of files) {
      if (file.type && !ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
        this.feedback.set(`Archivo rechazado (${file.name}): solo se permiten imágenes JPG, PNG, WEBP o HEIC.`);
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        this.feedback.set(`Archivo demasiado pesado (${file.name}): máximo 30 MB.`);
        continue;
      }
      const dataUrl = await this.compressImage(file);
      if (dataUrl) compressed.push(dataUrl);
    }
    if (compressed.length > 0) {
      this.uploadedImages.update((prev) => [...prev, ...compressed]);
      this.feedback.set(`${compressed.length} foto(s) de alta calidad lista(s) para publicar.`);
    }
    input.value = '';
  }

  protected removeUploadedImage(index: number): void {
    this.uploadedImages.update((prev) => prev.filter((_, i) => i !== index));
  }

  protected readonly standardSizes = STANDARD_SIZES;

  protected formatSizes(sizeLabel: string, stock: number): string {
    return formatSizesSummary(sizeLabel, stock);
  }

  protected isSizeEnabled(item: ProductDetail, sz: StandardSize): boolean {
    return parseAvailableSizes(item.sizeLabel, item.stock).includes(sz);
  }

  protected toggleSizeAvailability(item: ProductDetail, sz: StandardSize, rawPrice: string): void {
    if (!this.auth.isAdmin()) return;
    const current = parseAvailableSizes(item.sizeLabel, item.stock);
    const exists = current.includes(sz);
    const nextSizes: StandardSize[] = exists
      ? current.filter((s) => s !== sz)
      : [...current, sz];

    const encoded = encodeAvailableSizes(nextSizes);
    const priceMxn = Math.max(0, Number(rawPrice) || item.priceMxn || 0);
    // If admin turns OFF all sizes, mark garment out-of-stock (0); if turning ON a size from 0 stock, restore stock to 1
    const nextStock = nextSizes.length === 0 ? 0 : item.stock === 0 ? 1 : item.stock;

    this.inventoryFeedback.set(
      exists
        ? `Marcando talla ${sz} de ${item.sku} como AGOTADA en Supabase...`
        : `Activando talla ${sz} de ${item.sku} en Supabase...`
    );

    this.customCatalog.setOverride(
      item.sku,
      { stock: nextStock, priceMxn, sizeLabel: encoded },
      (_synced, msg) => {
        this.inventoryFeedback.set(msg);
      }
    );
  }

  protected saveItemChanges(sku: string, rawStock: string, rawPrice: string, currentSizeLabel: string): void {
    if (!this.auth.isAdmin()) return;
    const stock = Math.max(0, Number(rawStock) || 0);
    const priceMxn = Math.max(0, Number(rawPrice) || 0);
    const sizeLabel = currentSizeLabel || encodeAvailableSizes(STANDARD_SIZES);
    this.inventoryFeedback.set(`Guardando ${sku} en Supabase...`);
    this.customCatalog.setOverride(sku, { stock, priceMxn, sizeLabel }, (_synced, msg) => {
      this.inventoryFeedback.set(msg);
    });
  }

  protected toggleZeroStock(sku: string, currentStock: number, rawPrice: string, currentSizeLabel: string): void {
    if (!this.auth.isAdmin()) return;
    const nextStock = currentStock === 0 ? 1 : 0;
    const priceMxn = Math.max(0, Number(rawPrice) || 0);
    const nextSizeLabel =
      nextStock === 0
        ? encodeAvailableSizes([])
        : parseAvailableSizes(currentSizeLabel, 1).length > 0
          ? currentSizeLabel
          : encodeAvailableSizes(STANDARD_SIZES);
    this.inventoryFeedback.set(
      nextStock === 0 ? `Marcando ${sku} como AGOTADO en Supabase...` : `Reactivando ${sku} en Supabase...`
    );
    this.customCatalog.setOverride(sku, { stock: nextStock, priceMxn, sizeLabel: nextSizeLabel }, (_synced, msg) => {
      this.inventoryFeedback.set(msg);
    });
  }

  protected deletePiece(id: number, sku: string): void {
    if (!this.auth.isAdmin()) return;
    this.inventoryFeedback.set(`Eliminando ${sku} del catálogo público...`);
    this.customCatalog.removeProductBySkuOrId(id, sku, (_synced, msg) => {
      this.inventoryFeedback.set(msg);
    });
  }

  protected restoreDeleted(): void {
    if (!this.auth.isAdmin()) return;
    this.inventoryFeedback.set('Restaurando prendas en el servidor...');
    this.customCatalog.restoreAllHidden((_synced, msg) => {
      this.inventoryFeedback.set(msg);
    });
  }

  protected refreshFromServer(): void {
    this.inventoryFeedback.set('Actualizando inventario desde el servidor...');
    this.customCatalog.syncFromServer();
  }

  protected reconnectAdmin(): void {
    this.auth.logout();
    this.router.navigateByUrl('/auth');
  }

  protected createPiece(): void {
    if (!this.auth.isAdmin()) return;

    const photos = [...this.uploadedImages()];
    if (photos.length === 0 && this.imageUrl.trim()) {
      photos.push(this.imageUrl.trim());
    }
    if (photos.length === 0) {
      this.feedback.set('Selecciona al menos una foto o pega una URL de imagen.');
      return;
    }

    this.saving.set(true);
    this.feedback.set('Publicando prenda en el servidor...');

    const sanitize = (s: string) => s.replace(/[<>]/g, '').trim();
    const cat = this.categories().find((c) => c.id === this.categoryId) || FALLBACK_CATEGORIES[0];
    const br = this.brands().find((b) => b.id === this.brandId) || FALLBACK_BRANDS[0];
    const cleanSku = sanitize(this.sku).toUpperCase();
    const cleanTitle = sanitize(this.title);
    const cleanDesc = sanitize(this.description);
    const slug = `${cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${cleanSku.toLowerCase()}`;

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

    const newProduct: ProductDetail = {
      id: Date.now(),
      sku: cleanSku,
      title: cleanTitle,
      slug,
      description: cleanDesc,
      priceMxn: Math.max(0, Number(this.priceMxn) || 0),
      compareAtPriceMxn: null,
      sizeLabel: sanitize(this.sizeLabel).toUpperCase() || 'L',
      measurements: sanitize(this.measurements) || 'Verificadas por Thedocoo',
      styleEra: this.styleEra,
      conditionGrade: this.conditionGrade,
      stock: Math.max(0, Number(this.stock) || 0),
      dropTag: 'NEW DROP',
      featured: true,
      category: cat,
      brand: br,
      images
    };

    this.customCatalog.addProduct(newProduct, (_synced, msg) => {
      this.feedback.set(msg);
      this.saving.set(false);
    });

    this.sku = '';
    this.title = '';
    this.description = '';
    this.imageUrl = '';
    this.uploadedImages.set([]);
  }

  protected logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/');
  }

  private compressImage(file: File): Promise<string | null> {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 1600;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);

          // Prefer crisp WebP (preserves transparency at small size) when browser supports it
          const webpUrl = canvas.toDataURL('image/webp', 0.92);
          if (webpUrl.startsWith('data:image/webp')) {
            resolve(webpUrl);
            return;
          }

          // Fallback for Safari/iOS: preserve transparency on PNG, else high-quality JPEG
          const isPng = file.type === 'image/png';
          resolve(
            isPng
              ? canvas.toDataURL('image/png')
              : canvas.toDataURL('image/jpeg', 0.92)
          );
        };
        img.onerror = () => resolve(null);
        img.src = String(reader.result);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }
}
