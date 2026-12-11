import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LucideAngularModule, CalendarDays, ChartNoAxesColumn, Inbox, LucideIconData } from 'lucide-angular';

export interface NavDestination {
  path: string;
  label: string;
  icon: LucideIconData;
}

// Une destination de plus s'ajoute ici et apparaît dans la pilule sans autre changement.
export const NAV_DESTINATIONS: readonly NavDestination[] = [
  { path: '/today', label: 'Today', icon: CalendarDays },
  { path: '/backlog', label: 'Backlog', icon: Inbox },
  { path: '/suivi', label: 'Suivi', icon: ChartNoAxesColumn },
];

@Component({
  selector: 'app-floating-nav',
  imports: [RouterLink, RouterLinkActive, LucideAngularModule],
  templateUrl: './floating-nav.component.html',
  styleUrl: './floating-nav.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FloatingNavComponent {
  readonly destinations = NAV_DESTINATIONS;
}
