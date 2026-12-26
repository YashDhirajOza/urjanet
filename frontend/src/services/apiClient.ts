const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const DEMO_USER = import.meta.env.VITE_DEMO_USER ?? 'demo';
const DEMO_PASSWORD = import.meta.env.VITE_DEMO_PASSWORD ?? 'demo';

// Set VITE_RECORDED_DATA=1 to serve a recording of a real run, for a public page with no backend.
export const RECORDED = import.meta.env.VITE_RECORDED_DATA === '1';

const RECORDINGS: Record<string, string> = {
  '/api/energy-flow/live': '/demo/energy-flow.json',
  '/api/assets': '/demo/assets.json',
  '/api/alerts': '/demo/alerts.json',
  '/api/system/recommendation': '/demo/recommendation.json',
};

const recordingCache = new Map<string, unknown>();
let frame = 0;

async function fetchRecorded<T>(path: string): Promise<T> {
  const file = RECORDINGS[path];
  if (!file) {
    throw new Error(`No recording for ${path}`);
  }
  if (!recordingCache.has(file)) {
    const response = await fetch(file);
    if (!response.ok) {
      throw new Error(`Recording missing: ${file}`);
    }
    recordingCache.set(file, await response.json());
  }
  const recording = recordingCache.get(file);
  if (!Array.isArray(recording)) {
    return recording as T;
  }
  // Step through the snapshots so the page moves the way the real one does.
  if (path === '/api/energy-flow/live') {
    frame += 1;
  }
  return recording[frame % recording.length] as T;
}

let tokenRequest: Promise<string> | null = null;

async function login(): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/api/auth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: DEMO_USER, password: DEMO_PASSWORD }),
  });
  if (!response.ok) {
    throw new Error(`Login failed: ${response.status}`);
  }
  const body = (await response.json()) as { access_token: string };
  return body.access_token;
}

function getToken(): Promise<string> {
  if (!tokenRequest) {
    tokenRequest = login().catch((error) => {
      tokenRequest = null;
      throw error;
    });
  }
  return tokenRequest;
}

async function request(path: string, token: string): Promise<Response> {
  return fetch(`${API_BASE_URL}${path}`, { headers: { Authorization: `Bearer ${token}` } });
}

async function fetchJson<T>(path: string): Promise<T> {
  if (RECORDED) {
    return fetchRecorded<T>(path);
  }
  let response = await request(path, await getToken());
  if (response.status === 401) {
    // The token expired: drop it and log in once more.
    tokenRequest = null;
    response = await request(path, await getToken());
  }
  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }
  return (await response.json()) as T;
}

export interface EnergyFlowNode {
  node_id: string;
  label: string;
  power_kw: number;
}

export interface EnergyFlowEdge {
  source: string;
  target: string;
  power_kw: number;
}

export interface EnergyFlowState {
  generated_at: string;
  nodes: EnergyFlowNode[];
  edges: EnergyFlowEdge[];
}

export interface AlertsResponse {
  alerts: Array<{
    id: string;
    asset_id: string;
    metric_name: string;
    severity: string;
    message: string;
    resolver_action: Record<string, unknown>;
    raised_at: string;
  }>;
}

export interface RecommendationResponse {
  id: string;
  source: string;
  asset_scope: Record<string, unknown>;
  action: Record<string, unknown>;
  confidence?: number;
  received_at: string;
}

export interface AssetsResponse {
  assets: Array<{
    asset_id: string;
    asset_type: string;
    name: string;
    location?: string;
    rated_power_kw?: number;
    health_score?: number;
  }>;
}

export async function fetchEnergyFlow(): Promise<EnergyFlowState> {
  return fetchJson('/api/energy-flow/live');
}

export async function fetchAlerts(): Promise<AlertsResponse> {
  return fetchJson('/api/alerts');
}

export async function fetchRecommendation(): Promise<RecommendationResponse> {
  return fetchJson('/api/system/recommendation');
}

export async function fetchAssets(): Promise<AssetsResponse> {
  return fetchJson('/api/assets');
}
