"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import type { ExerciseDto } from "@/app/api/exercises/dto/exercise.dto";
import { formatEuro, formatVolume, formatWeight } from "@/lib/utils";
import { useExercise } from "@/components/exercise-provider";
import ConfirmModal from "@/components/confirm-modal";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type ExercisesSnapshot = {
  current: ExerciseDto | null;
  exercises: ExerciseDto[];
};

type ExerciseSummary = {
  undistributedContainers: {
    assigned: number;
    containerized: number;
    total: number;
  };
  remainingStock: {
    totals: {
      quantity: number;
      weight: number;
      volume: number;
      value: number;
    };
  };
};

/** The next label is always the current one plus one, never a guessed date. */
function nextLabelOf(current: ExerciseDto | null): string {
  if (!current) return "—";
  return String(Number(current.label) + 1).padStart(4, "0");
}

function SummaryContent({
  summary,
  isLoading,
}: {
  summary: ExerciseSummary | null;
  isLoading: boolean;
}) {
  if (isLoading) {
    return <p className="text-muted-foreground text-sm">Chargement du récapitulatif…</p>;
  }

  if (!summary) {
    return (
      <p className="text-muted-foreground text-sm">
        Le récapitulatif de l&apos;exercice est indisponible.
      </p>
    );
  }

  const { assigned, containerized, total } = summary.undistributedContainers;
  const { quantity, weight, volume, value } = summary.remainingStock.totals;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1">
        <p className="text-muted-foreground text-xs uppercase tracking-wide">
          Contenants non distribués
        </p>
        <p className="text-2xl font-semibold tabular-nums">{total}</p>
        <p className="text-muted-foreground text-sm">
          {assigned} attribué{assigned > 1 ? "s" : ""} · {containerized} empoté
          {containerized > 1 ? "s" : ""}
        </p>
      </div>
      <div className="space-y-1">
        <p className="text-muted-foreground text-xs uppercase tracking-wide">
          Reliquat de stock
        </p>
        <p className="text-2xl font-semibold tabular-nums">
          {formatWeight(quantity)} article{quantity > 1 ? "s" : ""}
        </p>
        <p className="text-muted-foreground text-sm">
          {formatWeight(weight)} kg · {formatVolume(volume)} m³ ·{" "}
          {formatEuro(value)}
        </p>
      </div>
    </div>
  );
}

export default function Page() {
  const router = useRouter();
  const { refreshExercises } = useExercise();
  const [snapshot, setSnapshot] = useState<ExercisesSnapshot>({
    current: null,
    exercises: [],
  });
  const [summary, setSummary] = useState<ExerciseSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSummaryLoading, setIsSummaryLoading] = useState(true);
  const [isPending, setIsPending] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  async function retrieveExercises() {
    setIsLoading(true);
    try {
      const response = await fetch("/api/exercises");
      if (!response.ok) throw new Error("Échec du chargement des exercices");
      setSnapshot((await response.json()) as ExercisesSnapshot);
    } catch (error) {
      console.log(error);
      toast.error("Impossible de charger les exercices");
    } finally {
      setIsLoading(false);
    }
  }

  async function retrieveSummary() {
    setIsSummaryLoading(true);
    try {
      // The danger zone always describes the current Exercise, even when the
      // user is consulting a past one in the rest of the application.
      const response = await fetch("/api/exercises/summary");
      if (!response.ok) throw new Error("Échec du chargement du récapitulatif");
      setSummary((await response.json()) as ExerciseSummary);
    } catch (error) {
      console.log(error);
      toast.error("Impossible de charger le récapitulatif de l'exercice");
    } finally {
      setIsSummaryLoading(false);
    }
  }

  useEffect(() => {
    retrieveExercises();
  }, []);

  useEffect(() => {
    if (!snapshot.current) return;
    retrieveSummary();
  }, [snapshot.current?.label]);

  async function passToNextExercise() {
    if (!snapshot.current) return;
    setIsPending(true);
    try {
      const response = await fetch("/api/exercises/next", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expected: snapshot.current.label }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as
          | { message?: string }
          | null;
        throw new Error(body?.message ?? "Impossible de passer à l'exercice suivant");
      }

      const body = (await response.json()) as ExercisesSnapshot;
      const current = body.current;
      if (!current) throw new Error("Exercice courant absent de la réponse");
      // Refresh the shared snapshot before navigating: otherwise the provider
      // would not know the new label yet and would bounce the URL back.
      await refreshExercises();
      setIsConfirmOpen(false);
      setSummary(null);
      setSnapshot(body);
      toast.success(`Exercice ${current.label} ouvert`);
      router.push(`/settings?exercise=${current.label}`);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Impossible de passer à l'exercice suivant",
      );
      await retrieveExercises();
    } finally {
      setIsPending(false);
    }
  }

  const nextLabel = nextLabelOf(snapshot.current);

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Réglages</h1>
        <p className="text-muted-foreground text-sm">
          Gérer l&apos;exercice affiché par l&apos;application.
        </p>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Exercice courant</CardTitle>
          <CardDescription>
            L&apos;exercice courant est celui du libellé le plus élevé. Les
            exercices antérieurs restent consultables et modifiables.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-muted-foreground text-sm">Chargement…</p>
          ) : (
            <div className="flex flex-wrap items-baseline gap-x-8 gap-y-2">
              <p className="text-3xl font-bold tabular-nums">
                {snapshot.current?.label ?? "Aucun"}
              </p>
              <p className="text-muted-foreground text-sm">
                Prochain exercice :{" "}
                <span className="font-medium text-foreground">{nextLabel}</span>
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="max-w-2xl border-destructive/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="size-4" />
            Zone de danger
          </CardTitle>
          <CardDescription>
            Le passage à l&apos;exercice suivant crée l&apos;exercice{" "}
            <span className="font-medium text-foreground">{nextLabel}</span> et
            le rend courant. Aucune donnée n&apos;est déplacée : le reliquat
            reste dans l&apos;exercice précédent.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <SummaryContent summary={summary} isLoading={isSummaryLoading} />
          <Button
            variant="destructive"
            disabled={!snapshot.current || isPending}
            onClick={() => setIsConfirmOpen(true)}
          >
            Passer à l&apos;exercice suivant
          </Button>
        </CardContent>
      </Card>

      <ConfirmModal
        open={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        pending={isPending}
        closeOnConfirm={false}
        onConfirm={passToNextExercise}
        onCancel={() => setIsConfirmOpen(false)}
      >
        <div className="space-y-4 text-sm">
          <p>
            L&apos;exercice{" "}
            <span className="font-semibold">{nextLabel}</span> va être créé et
            devenir l&apos;exercice courant.
          </p>
          <p className="text-muted-foreground">
            Les donations, demandes, contenants et stocks existants restent dans
            l&apos;exercice {snapshot.current?.label ?? "—"}.
          </p>
          <SummaryContent summary={summary} isLoading={isSummaryLoading} />
        </div>
      </ConfirmModal>
    </div>
  );
}
