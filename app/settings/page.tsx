"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import type { ExerciseDto } from "@/app/api/exercises/dto/exercise.dto";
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

/** The next label is always the current one plus one, never a guessed date. */
function nextLabelOf(current: ExerciseDto | null): string {
  if (!current) return "—";
  return String(Number(current.label) + 1).padStart(4, "0");
}

export default function Page() {
  const router = useRouter();
  const [snapshot, setSnapshot] = useState<ExercisesSnapshot>({
    current: null,
    exercises: [],
  });
  const [isLoading, setIsLoading] = useState(true);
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

  useEffect(() => {
    retrieveExercises();
  }, []);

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

      const body = (await response.json()) as { current: ExerciseDto };
      setIsConfirmOpen(false);
      toast.success(`Exercice ${body.current.label} ouvert`);
      router.push(`/settings?exercise=${body.current.label}`);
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
          Gérer la campagne de gestion affichée par l&apos;application.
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
        <CardContent>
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
        <div className="space-y-2 text-sm">
          <p>
            L&apos;exercice{" "}
            <span className="font-semibold">{nextLabel}</span> va être créé et
            devenir l&apos;exercice courant.
          </p>
          <p className="text-muted-foreground">
            Les donations, demandes, contenants et stocks existants restent dans
            l&apos;exercice {snapshot.current?.label ?? "—"}.
          </p>
        </div>
      </ConfirmModal>
    </div>
  );
}
