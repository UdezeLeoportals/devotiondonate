import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject, firstValueFrom } from 'rxjs';

export interface ChunkedUploadProgress {
  phase: 'uploading' | 'processing' | 'moderating' | 'compressing' | 'done' | 'error' | 'rejected';
  percent: number;
  currentChunk?: number;
  totalChunks?: number;
  message: string;
  videoId?: number;
}

export interface ChunkedUploadResult {
  success: boolean;
  data?: any;
  error?: string;
  rejected?: boolean;
}

@Injectable({ providedIn: 'root' })
export class ChunkedUploadService {

  private readonly CHUNK_SIZE = 5 * 1024 * 1024; // 5 MB
  private readonly POLL_INTERVAL = 4000; // 4 seconds

  constructor(private http: HttpClient) {}

  uploadVideo(
    file: File,
    metadata: { topic: string; speaker: string; description: string }
  ): { progress$: Observable<ChunkedUploadProgress>; result: Promise<ChunkedUploadResult> } {

    const progress$ = new Subject<ChunkedUploadProgress>();
    const result = this.doUpload(file, metadata, progress$);
    return { progress$: progress$.asObservable(), result };
  }

  private async doUpload(
    file: File,
    metadata: { topic: string; speaker: string; description: string },
    progress$: Subject<ChunkedUploadProgress>
  ): Promise<ChunkedUploadResult> {

    const totalChunks = Math.ceil(file.size / this.CHUNK_SIZE);

    try {
      // ── Step 1: Init ──
      progress$.next({ phase: 'uploading', percent: 0, message: 'Initializing upload...' });

      const initRes = await firstValueFrom(
        this.http.post<any>('/api/videos/upload/init', {
          filename: file.name,
          totalChunks,
          totalSize: file.size,
          topic: metadata.topic,
          speaker: metadata.speaker,
          description: metadata.description
        })
      );

      const uploadId = initRes?.data?.uploadId;
      if (!uploadId) throw new Error('Failed to initialize upload session');

      // ── Step 2: Upload chunks sequentially ──
      for (let i = 0; i < totalChunks; i++) {
        const start = i * this.CHUNK_SIZE;
        const end = Math.min(start + this.CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);

        const formData = new FormData();
        formData.append('uploadId', uploadId);
        formData.append('chunkIndex', String(i));
        formData.append('chunk', chunk, `chunk_${i}`);

        await this.uploadChunkWithRetry(formData, 3);

        const pct = Math.round(((i + 1) / totalChunks) * 60);
        progress$.next({
          phase: 'uploading', percent: pct,
          currentChunk: i + 1, totalChunks,
          message: `Uploading chunk ${i + 1} of ${totalChunks}...`
        });
      }

      // ── Step 3: Finalize (returns immediately now) ──
      progress$.next({ phase: 'processing', percent: 65, message: 'Merging video...' });

      await firstValueFrom(
        this.http.post<any>('/api/videos/upload/finalize', { uploadId })
      );

      // ── Step 4: Poll for processing status ──
      return await this.pollForCompletion(uploadId, progress$);

    } catch (err: any) {
      const errorMsg = err?.error?.message || err?.message ||
        'Upload failed. Please check your connection and try again.';
      progress$.next({ phase: 'error', percent: 0, message: errorMsg });
      progress$.complete();
      return { success: false, error: errorMsg };
    }
  }

  private async pollForCompletion(
    uploadId: string,
    progress$: Subject<ChunkedUploadProgress>
  ): Promise<ChunkedUploadResult> {

    const maxPolls = 450; // 30 min max

    for (let i = 0; i < maxPolls; i++) {
      await this.delay(this.POLL_INTERVAL);

      try {
        const res = await firstValueFrom(
          this.http.get<any>(`/api/videos/upload/status/${uploadId}`)
        );

        const status = res?.data?.status;
        const message = res?.data?.message || 'Processing...';

        switch (status) {
          case 'MODERATING':
            progress$.next({ phase: 'moderating', percent: 70,
              message: 'Scanning video for content compliance...' });
            break;
          case 'COMPRESSING':
            progress$.next({ phase: 'compressing', percent: 85,
              message: 'Compressing video...' });
            break;
          case 'READY':
            progress$.next({ phase: 'done', percent: 100,
              message: 'Video uploaded successfully!', videoId: res?.data?.videoId });
            progress$.complete();
            return { success: true, data: res?.data };
          case 'REJECTED':
            progress$.next({ phase: 'rejected', percent: 0, message });
            progress$.complete();
            return { success: false, error: message, rejected: true };
          case 'FAILED':
            progress$.next({ phase: 'error', percent: 0, message });
            progress$.complete();
            return { success: false, error: message };
          default:
            progress$.next({ phase: 'processing', percent: 68, message });
        }
      } catch {
        // Network error during poll — retry silently
      }
    }

    progress$.next({ phase: 'error', percent: 0,
      message: 'Processing timed out. Please check back later.' });
    progress$.complete();
    return { success: false, error: 'Processing timed out' };
  }

  private async uploadChunkWithRetry(formData: FormData, maxAttempts: number): Promise<void> {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        await firstValueFrom(this.http.post<any>('/api/videos/upload/chunk', formData));
        return;
      } catch (err) {
        if (attempt === maxAttempts) throw err;
        await this.delay(1000 * attempt);
      }
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
