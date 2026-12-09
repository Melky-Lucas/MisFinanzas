import { Component, inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Category } from '../../core/models/finance.models';
import { CategoryService } from '../../core/services/category.service';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { CategoryDialogComponent } from './category-dialog/category-dialog.component';

@Component({
  selector: 'app-categories',
  imports: [MatButtonModule, MatCardModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './categories.component.html',
  styleUrl: './categories.component.css',
})
export class CategoriesComponent implements OnInit {
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly categoryService = inject(CategoryService);

  async ngOnInit(): Promise<void> {
    await this.categoryService.loadCategories();
  }

  openCreateCategory(): void {
    const ref = this.dialog.open(CategoryDialogComponent);
    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        this.snackBar.open('Categoría creada correctamente.', 'Cerrar', { duration: 3000 });
      }
    });
  }

  openEditCategory(category: Category): void {
    const ref = this.dialog.open(CategoryDialogComponent, {
      data: { category },
    });
    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        this.snackBar.open('Categoría actualizada.', 'Cerrar', { duration: 3000 });
      }
    });
  }

  confirmDeleteCategory(category: Category): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Eliminar categoría',
        message: `¿Seguro que deseas eliminar la categoría "${category.name}"?`,
      },
    });

    ref.afterClosed().subscribe(async (confirmed) => {
      if (!confirmed) {
        return;
      }

      const result = await this.categoryService.deleteCategory(category.id);
      if (result.error) {
        this.snackBar.open(result.error, 'Cerrar', { duration: 4500 });
      } else {
        this.snackBar.open('Categoría eliminada.', 'Cerrar', { duration: 3000 });
      }
    });
  }
}
