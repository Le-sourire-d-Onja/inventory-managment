"use client";

import { DataTable } from "@/components/data-table";
import { useEffect, useState } from "react";
import { columns } from "./columns";
import { AssociationDto } from "../api/associations/dto/association.dto";
import AssociationModal, { Permission } from "./association-modal";
import { Button } from "@/components/ui/button";
import ConfirmModal from "@/components/confirm-modal";
import { Download, Plus } from "lucide-react";
import { toast } from "sonner";
import { useExercise } from "@/components/exercise-provider";
import { downloadResponse } from "@/lib/download";

enum Modals {
  ASSOCIATION,
  REMOVE,
  NONE,
}

export default function Page() {
  const [data, setData] = useState<AssociationDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [opennedModal, setOpennedModal] = useState<Modals>(Modals.NONE);
  const [selectedData, setSelectedData] = useState<AssociationDto | null>(null);
  const [modalPermission, setModalPermission] = useState<Permission>(
    Permission.READ,
  );
  const { withExercise, isReady, selected } = useExercise();

  async function retrieveAssociations() {
    setIsLoading(true);
    fetch(withExercise("/api/associations"))
      .then((res) => {
        if (res.ok) return res.json();
        throw res;
      })
      .then((res) =>
        res.map((obj: any) => AssociationDto.parse(obj, obj.demand_count ?? 0)),
      )
      .then((data) => setData(data))
      .catch((err) => console.log(err))
      .finally(() => setIsLoading(false));
  }

  async function deleteAssociation(id: string) {
    const response = await fetch(`/api/associations?id=${id}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as
        | { message?: string }
        | null;
      toast.error(
        body?.message ?? "Impossible de supprimer cette association.",
      );
      await retrieveAssociations();
      return;
    }
    setData((prev) => prev.filter((association) => association.id !== id));
  }

  useEffect(() => {
    if (!isReady) return;
    retrieveAssociations();
  }, [isReady, selected]);

  function openModal(modal: Modals, id?: string) {
    const foundSelected =
      data.find((association) => association.id === id) ?? null;
    setSelectedData(foundSelected);
    setOpennedModal(modal);
  }

  function closeModal(open: boolean) {
    if (open) return;
    if (modalPermission === Permission.WRITE) retrieveAssociations();
    setModalPermission(Permission.READ);
    setOpennedModal(Modals.NONE);
    setSelectedData(null);
  }

  async function onExport() {
    setIsLoading(true);
    try {
      const response = await fetch(withExercise("/api/associations/export"));
      if (!response.ok) throw response;
      await downloadResponse(response, "associations.xlsx");
    } catch (err) {
      console.log(err);
    } finally {
      setIsLoading(false);
    }
  }

  async function onExportAssociation(id: string) {
    setExportingId(id);
    try {
      const response = await fetch(
        withExercise(`/api/associations/export?id=${encodeURIComponent(id)}`),
      );
      if (!response.ok) throw response;

      await downloadResponse(response, `association-${id}.xlsx`);
    } catch (err) {
      console.error(err);
      toast.error("Impossible d'exporter l'association.");
    } finally {
      setExportingId(null);
    }
  }

  function onView(id: string) {
    setModalPermission(Permission.READ);
    openModal(Modals.ASSOCIATION, id);
  }

  function onEdit(id: string) {
    setModalPermission(Permission.WRITE);
    openModal(Modals.ASSOCIATION, id);
  }

  function onCreate() {
    setModalPermission(Permission.WRITE);
    openModal(Modals.ASSOCIATION);
  }

  function onRemove(id: string) {
    openModal(Modals.REMOVE, id);
  }

  return (
    <div className="flex flex-col gap-4 w-full">
      <div className="flex justify-between">
        <h1 className="scroll-m-20 text-xl font-extrabold tracking-tight text-balance">
          Associations
        </h1>
        <div className="flex gap-2">
          <Button onClick={() => onExport()}>
            <span className="hidden md:flex"> Exporter les associations </span>
            <Download />
          </Button>
          <Button onClick={() => onCreate()}>
            <span className="hidden md:flex"> Créer une association </span>
            <Plus />
          </Button>
        </div>
      </div>

      <AssociationModal
        data={selectedData}
        open={opennedModal === Modals.ASSOCIATION}
        onOpenChange={closeModal}
        permission={modalPermission}
      />

      <ConfirmModal
        open={opennedModal === Modals.REMOVE}
        onOpenChange={closeModal}
        onConfirm={() => selectedData && deleteAssociation(selectedData.id)}
        onCancel={() => closeModal(false)}
      >
        Vous êtes sur le point de supprimer l'association{" "}
        {selectedData?.name ?? "Inconnue"}. Êtes-vous sûr de vouloir continuer ?
      </ConfirmModal>

      <DataTable
        data={data}
        columns={columns(onView, onEdit, onRemove, onExportAssociation, exportingId)}
        searchColumnId="name"
        isLoading={isLoading}
      />
    </div>
  );
}
