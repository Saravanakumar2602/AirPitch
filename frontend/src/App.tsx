import { useEffect, useState } from 'react';
import { Activity, ShieldCheck, Wind } from 'lucide-react';
import type { HealthResponse } from '@airpitch/shared';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { fetchHealth } from '@/services/api';

export function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    fetchHealth()
      .then((data) => {
        if (active) {
          setHealth(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to reach AirPitch API');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-teal-700 text-white">
              <Wind className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-base font-semibold leading-none text-slate-900">AirPitch</h1>
              <p className="mt-0.5 text-xs text-slate-500">Better air. Better play.</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {loading && <Badge variant="secondary">Checking API…</Badge>}
            {!loading && health && (
              <Badge variant={health.mode === 'live' ? 'success' : 'warning'}>
                API {health.status.toUpperCase()} · {health.mode.toUpperCase()}
              </Badge>
            )}
            {!loading && error && <Badge variant="destructive">API Offline</Badge>}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-teal-700" />
                Uncertainty-Aware Ground Decisions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-slate-600">
              <p>
                AirPitch evaluates station proximity, reading freshness, and pollutant completeness
                before ranking campus cricket grounds during winter smog.
              </p>
              <p className="text-xs text-slate-500">
                Phase 1 Foundation active — API integration, confidence engine, map, and forecast
                windows will be layered in Phases 2–4.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-teal-700" />
                Backend Connectivity
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-600">
              {loading && <p>Connecting to backend health endpoint…</p>}
              {!loading && health && (
                <dl className="grid grid-cols-2 gap-y-1.5 text-xs">
                  <dt className="text-slate-500">Service</dt>
                  <dd className="font-medium text-slate-900">{health.service}</dd>
                  <dt className="text-slate-500">Mode</dt>
                  <dd className="font-medium text-slate-900">{health.mode}</dd>
                  <dt className="text-slate-500">Server Time (UTC)</dt>
                  <dd className="font-mono text-slate-900">{health.timestampUtc}</dd>
                </dl>
              )}
              {!loading && error && (
                <p className="text-xs text-red-700">
                  {error}. Start the backend dev server on port 3001 to verify live connectivity.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

export default App;
