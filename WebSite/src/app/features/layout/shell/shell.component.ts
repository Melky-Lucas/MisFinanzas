import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';

interface NavItem {
  label: string;
  route: string;
  icon: string;
}

@Component({
  selector: 'app-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
  ],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.css',
})
export class ShellComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly breakpointObserver = inject(BreakpointObserver);
  protected readonly themeService = inject(ThemeService);

  protected readonly loggingOut = signal(false);
  protected readonly isMobile = toSignal(
    this.breakpointObserver.observe('(max-width: 840px)').pipe(map((state) => state.matches)),
    { initialValue: false }
  );

  protected readonly userEmail = computed(() => this.authService.user()?.email ?? '');
  protected readonly userName = computed(() => {
    const metadata = this.authService.user()?.user_metadata as { full_name?: string } | undefined;
    return metadata?.full_name || this.userEmail() || 'Usuario';
  });

  protected readonly navItems: NavItem[] = [
    { label: 'Resumen mensual', route: '/app/resumen', icon: 'dashboard' },
    { label: 'Movimientos', route: '/app/movimientos', icon: 'swap_horiz' },
    { label: 'Categorías', route: '/app/categorias', icon: 'category' },
    { label: 'Presupuestos', route: '/app/presupuestos', icon: 'savings' },
  ];

  async logout(): Promise<void> {
    if (this.loggingOut()) {
      return;
    }

    this.loggingOut.set(true);
    await this.authService.logout();
    this.loggingOut.set(false);
    await this.router.navigateByUrl('/login');
  }
}
