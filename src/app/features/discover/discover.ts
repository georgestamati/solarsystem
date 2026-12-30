import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCard } from '@angular/material/card';
import { DISCOVER_PAGES } from '../../core/utils/pages';
import { TexturePipe } from '../../shared/pipes/texture-pipe';

@Component({
  selector: 'app-discover',
  imports: [MatCard, RouterLink, TexturePipe],
  templateUrl: './discover.html',
  styleUrl: './discover.scss',
})
export class Discover {
  protected readonly pages = DISCOVER_PAGES;
}
