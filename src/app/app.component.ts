import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { LinkItem, SnipApiService } from './snip-api.service';

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  private readonly api = inject(SnipApiService);

  readonly urlInput = signal('');
  readonly createdLink = signal<LinkItem | null>(null);
  readonly links = signal<LinkItem[]>([]);
  readonly loading = signal(false);
  readonly loadingList = signal(false);
  readonly error = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    await this.refreshLinks();
  }

  async createShortLink(): Promise<void> {
    this.error.set(null);
    this.createdLink.set(null);

    const url = this.urlInput().trim();
    if (!this.isHttpUrl(url)) {
      this.error.set('Enter a valid URL that starts with http:// or https://');
      return;
    }

    this.loading.set(true);
    try {
      const link = await firstValueFrom(this.api.createLink(url));
      this.createdLink.set(link);
      this.urlInput.set('');
      await this.refreshLinks();
    } catch (err) {
      this.error.set(this.getErrorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  async refreshLinks(): Promise<void> {
    this.loadingList.set(true);
    try {
      const allLinks = await firstValueFrom(this.api.listLinks());
      this.links.set(allLinks);
    } catch (err) {
      this.error.set(this.getErrorMessage(err));
    } finally {
      this.loadingList.set(false);
    }
  }

  private isHttpUrl(value: string): boolean {
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const apiMessage =
        (typeof error.error === 'object' && error.error && 'error' in error.error
          ? String(error.error.error)
          : null) ||
        (typeof error.error === 'string' ? error.error : null);

      return apiMessage || `Request failed (${error.status || 'network error'})`;
    }

    return 'Unexpected error';
  }
}
