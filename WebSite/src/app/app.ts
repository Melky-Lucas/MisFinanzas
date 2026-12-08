import { Component, signal } from '@angular/core';
import {MatSlideToggle} from '@angular/material/slide-toggle';
import { RouterOutlet, RouterLinkWithHref } from '@angular/router';

@Component({
  imports: [RouterOutlet, MatSlideToggle, RouterLinkWithHref],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('WebSite');
}
