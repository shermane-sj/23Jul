import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface LinkItem {
  code: string;
  url: string;
  shortUrl: string;
  hits: number;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class SnipApiService {
  private readonly baseUrl = 'http://localhost:3000';

  constructor(private readonly http: HttpClient) {}

  createLink(url: string): Observable<LinkItem> {
    return this.http.post<LinkItem>(`${this.baseUrl}/api/links`, { url });
  }

  listLinks(): Observable<LinkItem[]> {
    return this.http.get<LinkItem[]>(`${this.baseUrl}/api/links`);
  }
}
