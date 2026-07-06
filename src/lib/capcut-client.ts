// CapCut client — calls the Next.js /api/capcut proxy, which forwards to VectCutAPI

const BASE = '/api/capcut';

async function call<T>(endpoint: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}?endpoint=${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
  return data as T;
}

export interface DraftResult {
  draft_id: string;
  width: number;
  height: number;
  fps: number;
  duration: number;
  created_at: string;
}

export interface MediaDuration {
  duration: number;
  format?: string;
  width?: number;
  height?: number;
}

export interface OperationResult {
  success: boolean;
  [key: string]: unknown;
}

export const capcut = {
  /** Check whether the CapCut API backend is reachable */
  healthCheck: () => fetch(BASE).then((r) => r.json()) as Promise<{ status: string; capcut_api_url: string }>,

  createDraft: (opts: { width?: number; height?: number; fps?: number } = {}) =>
    call<{ result: DraftResult }>('/create_draft', { width: 1920, height: 1080, fps: 30, ...opts }),

  addVideo: (params: {
    draft_id: string;
    video_url: string;
    start: number;
    end: number;
    volume?: number;
    transition?: string;
    speed?: number;
  }) => call<OperationResult>('/add_video', params),

  addAudio: (params: {
    draft_id: string;
    audio_url: string;
    start: number;
    end: number;
    volume?: number;
    fade_in?: number;
    fade_out?: number;
  }) => call<OperationResult>('/add_audio', params),

  addText: (params: {
    draft_id: string;
    text: string;
    start: number;
    end: number;
    font_size?: number;
    font_color?: string;
    position_x?: number;
    position_y?: number;
    animation?: string;
  }) => call<OperationResult>('/add_text', params),

  addImage: (params: {
    draft_id: string;
    image_url: string;
    start: number;
    end: number;
    position_x?: number;
    position_y?: number;
    scale?: number;
    rotation?: number;
  }) => call<OperationResult>('/add_image', params),

  addSubtitle: (params: {
    draft_id: string;
    srt_content: string;
    font_size?: number;
    font_color?: string;
    background_enabled?: boolean;
  }) => call<OperationResult>('/add_subtitle', params),

  addEffect: (params: {
    draft_id: string;
    effect_name: 'blur' | 'sharpen' | 'brightness' | 'contrast' | 'saturation' | 'vignette' | 'grain' | 'glitch';
    start: number;
    end: number;
    intensity?: number;
  }) => call<OperationResult>('/add_effect', params),

  addSticker: (params: {
    draft_id: string;
    sticker_url: string;
    start: number;
    end: number;
    position_x?: number;
    position_y?: number;
    scale?: number;
  }) => call<OperationResult>('/add_sticker', params),

  addKeyframe: (params: {
    draft_id: string;
    track_name: string;
    property_types: string[];
    times: number[];
    values: string[];
  }) => call<OperationResult>('/add_keyframe', params),

  saveDraft: (draft_id: string) =>
    call<{ result: { draft_url: string; status: string } }>('/save_draft', { draft_id }),

  getDuration: (url: string) =>
    call<{ result: MediaDuration }>('/get_duration', { url }),
};
