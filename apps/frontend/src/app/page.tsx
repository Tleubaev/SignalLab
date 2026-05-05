'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { apiUrl } from '@/lib/api';

const formSchema = z.object({
  type: z.enum([
    'success',
    'validation_error',
    'system_error',
    'slow_request',
    'teapot',
  ]),
  name: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

type HealthResponse = { status: string; timestamp: string };
type RunResponse = { id: string; status: string; duration: number };
type ScenarioRun = {
  id: string;
  type: string;
  status: string;
  duration: number | null;
  timestamp: string;
  name?: string;
};

async function fetchHealth(): Promise<HealthResponse> {
  const res = await fetch(apiUrl('/api/health'));
  if (!res.ok) {
    throw new Error(`Health check failed (${res.status})`);
  }
  return (await res.json()) as HealthResponse;
}

async function fetchRuns(): Promise<ScenarioRun[]> {
  const res = await fetch(apiUrl('/api/scenarios/runs?limit=20'));
  if (!res.ok) {
    throw new Error(`Run history failed (${res.status})`);
  }
  return (await res.json()) as ScenarioRun[];
}

function badgeVariant(status: string): 'success' | 'warning' | 'error' | 'outline' {
  if (status === 'completed') {
    return 'success';
  }
  if (status === 'validation_error' || status === 'teapot') {
    return 'warning';
  }
  if (status === 'system_error') {
    return 'error';
  }
  return 'outline';
}

export default function HomePage() {
  const queryClient = useQueryClient();
  const health = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
    refetchInterval: 30_000,
  });

  const runs = useQuery({
    queryKey: ['scenario-runs'],
    queryFn: fetchRuns,
    refetchInterval: 10_000,
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { type: 'success', name: '' },
  });

  const runScenario = useMutation({
    mutationFn: async (values: FormValues) => {
      const res = await fetch(apiUrl('/api/scenarios/run'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: values.type,
          ...(values.name ? { name: values.name } : {}),
        }),
      });
      if (!res.ok) {
        let message = `Request failed (${res.status})`;
        try {
          const parsed = (await res.json()) as { message?: string | string[] };
          if (Array.isArray(parsed.message)) {
            message = parsed.message.join(', ');
          } else if (typeof parsed.message === 'string') {
            message = parsed.message;
          }
        } catch {
          // fallback to status-only error message
        }
        throw new Error(message);
      }
      return (await res.json()) as RunResponse;
    },
    onSuccess: (data) => {
      toast.success(`Scenario finished: ${data.status}`, {
        description: `Run ID ${data.id}, duration ${data.duration} ms`,
      });
      void queryClient.invalidateQueries({ queryKey: ['scenario-runs'] });
    },
    onError: (error) => {
      toast.error('Scenario failed', {
        description: (error as Error).message,
      });
      void queryClient.invalidateQueries({ queryKey: ['scenario-runs'] });
    },
  });

  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-col gap-2 border-b pb-6">
        <nav className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          <Link className="font-medium text-foreground" href="/">
            Home
          </Link>
          <span aria-hidden>·</span>
          <a
            className="underline-offset-4 hover:text-foreground hover:underline"
            href={`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'}/api/docs`}
            rel="noreferrer"
            target="_blank"
          >
            API docs
          </a>
        </nav>
        <h1 className="text-3xl font-semibold tracking-tight">Signal Lab</h1>
        <p className="text-muted-foreground">
          Observability demo: run scenarios and inspect metrics, logs, and traces.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Scenario Runner</CardTitle>
            <CardDescription>
              Select scenario type and run{' '}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                POST /api/scenarios/run
              </code>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={form.handleSubmit((values) =>
                runScenario.mutate(values),
              )}
            >
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="type">
                  Scenario type
                </label>
                <select
                  id="type"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  {...form.register('type')}
                >
                  <option value="success">success</option>
                  <option value="validation_error">validation_error</option>
                  <option value="system_error">system_error</option>
                  <option value="slow_request">slow_request</option>
                  <option value="teapot">teapot</option>
                </select>
                {form.formState.errors.type && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.type.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="name">
                  Name (optional)
                </label>
                <Input
                  id="name"
                  placeholder="My test run"
                  {...form.register('name')}
                />
              </div>
              <Button disabled={runScenario.isPending} type="submit">
                {runScenario.isPending ? 'Running scenario...' : 'Run Scenario'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>API Health</CardTitle>
            <CardDescription>
              Polled with TanStack Query from{' '}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                GET /api/health
              </code>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {health.isPending && <p>Loading health...</p>}
            {health.isError && (
              <p className="text-destructive">{(health.error as Error).message}</p>
            )}
            {health.isSuccess && (
              <div className="rounded-md border bg-muted/40 p-3 font-mono text-xs">
                <p>status: {health.data.status}</p>
                <p>timestamp: {health.data.timestamp}</p>
              </div>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void health.refetch()}
            >
              Refresh health
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Run History</CardTitle>
          <CardDescription>
            Latest 20 runs from{' '}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">
              GET /api/scenarios/runs
            </code>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {runs.isPending && <p className="text-sm">Loading run history...</p>}
          {runs.isError && (
            <p className="text-sm text-destructive">{(runs.error as Error).message}</p>
          )}
          {runs.isSuccess && runs.data.length === 0 && (
            <p className="text-sm text-muted-foreground">No runs yet.</p>
          )}
          {runs.isSuccess &&
            runs.data.map((run) => (
              <div
                key={run.id}
                className="flex flex-col gap-2 rounded-lg border p-3 text-sm md:flex-row md:items-center md:justify-between"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{run.type}</span>
                  <Badge variant={badgeVariant(run.status)}>{run.status}</Badge>
                  {run.name ? (
                    <span className="text-muted-foreground">name: {run.name}</span>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-4 font-mono text-xs text-muted-foreground">
                  <span>duration: {run.duration ?? '-'} ms</span>
                  <span>{new Date(run.timestamp).toLocaleString()}</span>
                </div>
              </div>
            ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Observability Links</CardTitle>
          <CardDescription>Quick links for verification walkthrough</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            Grafana Dashboard:{' '}
            <a
              className="underline underline-offset-4"
              href="http://localhost:3100"
              rel="noreferrer"
              target="_blank"
            >
              http://localhost:3100
            </a>
          </p>
          <p>
            Loki Explore query:{' '}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">
              {'{app="signal-lab"}'}
            </code>
          </p>
          <p>
            Sentry: check project dashboard for captured exception from{' '}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">
              system_error
            </code>
          </p>
          <p>
            Prometheus metrics:{' '}
            <a
              className="underline underline-offset-4"
              href="http://localhost:3001/metrics"
              rel="noreferrer"
              target="_blank"
            >
              http://localhost:3001/metrics
            </a>
          </p>
        </CardContent>
      </Card>
      {runScenario.isError && (
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-destructive">
              {(runScenario.error as Error).message}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
