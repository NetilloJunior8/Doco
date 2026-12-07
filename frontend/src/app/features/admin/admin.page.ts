import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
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
import { DocoSectionHeaderComponent } from '../../shared/components/doco-section-header.component';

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
          title="SUBIR PRENDAS AL CATÁLOGO"
        />
        <div class="admin-top-actions font-mono">
          <a routerLink="/" class="top-btn">VER CATÁLOGO →</a>
          <button type="button" class="top-btn top-btn--logout" (click)="logout()">CERRAR SESIÓN</button>
        </div>
      </div>

      <form class="admin-card" (ngSubmit)="createPiece()">
        <div class="grid-2">
          <label class="font-mono">
            <span>SKU ÚNICO (EJ. TS-031, S-009, SH-011)</span>
            <input type="text" [(ngModel)]="sku" name="sku" placeholder="TS-031" required />
          </label>
          <label class="font-mono">
            <span>TÍTULO DE LA PIEZA</span>
            <input type="text" [(ngModel)]="title" name="title" placeholder="Playera Vintage..." required />
          </label>
        </div>

        <label class="font-mono">
          <span>DESCRIPCIÓN</span>
          <textarea [(ngModel)]="description" name="description" rows="2" placeholder="Detalles de la prenda, estado, gráficos..." required></textarea>
        </label>

        <div class="grid-3">
          <label class="font-mono">
            <span>TALLA</span>
            <input type="text" [(ngModel)]="sizeLabel" name="sizeLabel" placeholder="L / XL / M" required />
          </label>
          <label class="font-mono">
            <span>MEDIDAS (OPCIONAL)</span>
            <input type="text" [(ngModel)]="measurements" name="measurements" placeholder="Pecho 58cm · Largo 74cm" />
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

      @if (customCatalog.customProducts().length > 0) {
        <div class="custom-list font-mono">
          <h3>PIEZAS SUBIDAS POR EL DUEÑO ({{ customCatalog.customProducts().length }})</h3>
          <div class="custom-grid">
            @for (item of customCatalog.customProducts(); track item.id) {
              <div class="custom-row">
                <img [src]="item.images[0]?.imageUrl" [alt]="item.title" class="custom-thumb" />
                <div class="custom-info">
                  <strong>{{ item.sku }}</strong>
                  <span>{{ item.title }}</span>
                </div>
                <button type="button" class="del-btn" (click)="customCatalog.removeProduct(item.id)">
                  [ ELIMINAR ]
                </button>
              </div>
            }
          </div>
        </div>
      }
    </section>
  `,
  styles: [`
    .admin-wrap { padding-top: 2.5rem; padding-bottom: 4rem; }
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
    .admin-card {
      padding: 1.75rem;
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-card);
    }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; }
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
    .custom-list {
      margin-top: 2.5rem;
      border-top: 1px solid var(--border-subtle);
      padding-top: 1.5rem;
    }
    .custom-list h3 {
      font-size: 0.8rem;
      letter-spacing: 0.1em;
      margin-bottom: 1rem;
    }
    .custom-grid { display: flex; flex-direction: column; gap: 0.65rem; }
    .custom-row {
      display: flex;
      align-items: center;
      gap: 0.85rem;
      padding: 0.65rem;
      border: 1px solid var(--border-subtle);
      background: var(--bg-surface);
    }
    .custom-thumb { width: 48px; height: 48px; object-fit: contain; }
    .custom-info { flex: 1; display: flex; flex-direction: column; font-size: 0.74rem; }
    .del-btn {
      background: transparent;
      border: none;
      color: var(--text-muted);
      font-size: 0.7rem;
      cursor: pointer;
    }
    @media (max-width: 760px) {
      .grid-2, .grid-3, .grid-4 { grid-template-columns: 1fr; }
    }
  `]
})
export class AdminPageComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly catalogService = inject(CatalogService);
  private readonly checkoutService = inject(CheckoutService);
  protected readonly customCatalog = inject(CustomCatalogService);

  protected readonly categories = signal<Category[]>(FALLBACK_CATEGORIES);
  protected readonly brands = signal<Brand[]>(FALLBACK_BRANDS);
  protected readonly uploadedImages = signal<string[]>([]);
  protected readonly saving = signal(false);
  protected readonly feedback = signal('');

  protected sku = '';
  protected title = '';
  protected description = '';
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
      const dataUrl = await this.compressImage(file);
      if (dataUrl) compressed.push(dataUrl);
    }
    this.uploadedImages.update((prev) => [...prev, ...compressed]);
    input.value = '';
  }

  protected removeUploadedImage(index: number): void {
    this.uploadedImages.update((prev) => prev.filter((_, i) => i !== index));
  }

  protected createPiece(): void {
    const photos = [...this.uploadedImages()];
    if (photos.length === 0 && this.imageUrl.trim()) {
      photos.push(this.imageUrl.trim());
    }
    if (photos.length === 0) {
      this.feedback.set('Selecciona al menos una foto o pega una URL de imagen.');
      return;
    }

    this.saving.set(true);
    this.feedback.set('');

    const cat = this.categories().find((c) => c.id === this.categoryId) || FALLBACK_CATEGORIES[0];
    const br = this.brands().find((b) => b.id === this.brandId) || FALLBACK_BRANDS[0];
    const cleanSku = this.sku.trim().toUpperCase();
    const slug = `${this.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${cleanSku.toLowerCase()}`;

    const images: ProductImage[] = photos.map((url, idx) => ({
      imageUrl: url,
      altText:
        idx === 0
          ? `Frente ${this.title}`
          : idx === 1
            ? `Espalda ${this.title}`
            : `Detalle ${idx} ${this.title}`,
      sortOrder: idx,
      primaryImage: idx === 0
    }));

    const newProduct: ProductDetail = {
      id: Date.now(),
      sku: cleanSku,
      title: this.title.trim(),
      slug,
      description: this.description.trim(),
      priceMxn: 1500,
      compareAtPriceMxn: null,
      sizeLabel: this.sizeLabel.trim().toUpperCase(),
      measurements: this.measurements.trim() || 'Verificadas por Thedocoo',
      styleEra: this.styleEra,
      conditionGrade: this.conditionGrade,
      stock: this.stock,
      dropTag: 'NEW DROP',
      featured: true,
      category: cat,
      brand: br,
      images
    };

    // Publish immediately in live frontend catalog
    this.customCatalog.addProduct(newProduct);

    // Also attempt backend sync if backend is awake
    this.checkoutService
      .createAdminProduct({
        sku: cleanSku,
        title: newProduct.title,
        description: newProduct.description,
        priceMxn: newProduct.priceMxn,
        compareAtPriceMxn: null,
        sizeLabel: newProduct.sizeLabel,
        measurements: newProduct.measurements || 'Verificadas por Thedocoo',
        styleEra: newProduct.styleEra,
        conditionGrade: newProduct.conditionGrade,
        stock: newProduct.stock,
        dropTag: newProduct.dropTag || 'NEW DROP',
        featured: true,
        categoryId: cat.id,
        brandId: br.id,
        imageUrls: photos
      })
      .subscribe({
        next: () => {},
        error: () => {}
      });

    this.feedback.set(`Pieza publicada en el catálogo: ${newProduct.title} (${newProduct.sku})`);
    this.sku = '';
    this.title = '';
    this.description = '';
    this.imageUrl = '';
    this.uploadedImages.set([]);
    this.saving.set(false);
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
          const maxDim = 900;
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
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/webp', 0.84));
        };
        img.onerror = () => resolve(null);
        img.src = String(reader.result);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }
}
