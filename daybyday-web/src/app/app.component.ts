import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LucideIconConfig } from 'lucide-angular';
import { FloatingNavComponent } from './shared/floating-nav/floating-nav.component';
import { ThemeService } from './core/services/theme.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, FloatingNavComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  constructor() {
    // Instancie le thème dès l'ouverture, quel que soit l'écran d'arrivée.
    inject(ThemeService);
    // Trait commun à toutes les icônes de la charte.
    inject(LucideIconConfig).strokeWidth = 1.75;
  }
}
