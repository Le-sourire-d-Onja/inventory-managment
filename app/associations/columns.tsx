import { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Download, Eye, Loader2, Pen, Trash } from "lucide-react";
import { AssociationDto } from "../api/associations/dto/association.dto";

export const columns = (
  onView: (id: string) => void,
  onEdit: (id: string) => void,
  onRemove: (id: string) => void,
  onExport: (id: string) => void,
  exportingId: string | null = null,
): ColumnDef<AssociationDto>[] => [
  {
    id: "name",
    accessorKey: "name",
    header: "Nom",
    cell: (props) => {
      const row = props.row.original;
      return (
        <div className="flex flex-col">
          <p className="w-70 overflow-clip text-ellipsis"> {row.name} </p>
          <p className="text-muted-foreground text-xs">{AssociationDto.typeTxt(row.type)}</p>
        </div>
      );
    },
  },
  {
    accessorFn: (row) => `${row.email} ${row.phone}`,
    header: "Contact",
    cell: (props) => {
      const row = props.row.original;
      return (
        <div className="grid grid-cols-[fit-content(110px)_220px] grid-rows-3 gap-x-2 overflow-ellipsis">
          <p> Responsable: </p>
          <p className="overflow-clip"> {row.person_in_charge} </p>
          <p> Email: </p>
          <p className="overflow-clip"> {row.email} </p>
          <p> Téléphone: </p>
          <p className="overflow-clip"> {row.phone} </p>
        </div>
      );
    },
  },
  {
    accessorKey: "address",
    header: "Adresse",
    cell: (props) => {
      const row = props.row.original;
      return (
        <div className="flex max-w-[150px]">
          <p className="break-words whitespace-normal">{row.address}</p>
        </div>
      );
    },
  },
  {
    accessorKey: "demand_count",
    header: "Demandes",
    cell: (props) => (
      <span className="tabular-nums">{props.row.original.demand_count ?? 0}</span>
    ),
  },
  {
    accessorKey: "description",
    header: "Description",
    cell: (props) => {
      const row = props.row.original;
      return (
        <>
          {row.description && row.description.length > 30
            ? `${row.description.substring(0, 30)}...`
            : row.description}{" "}
        </>
      );
    },
  },
  {
    id: "actions",
    cell: (props) => {
      const row = props.row.original;
      return (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            onClick={() => onExport(row.id)}
            disabled={exportingId !== null}
            title="Exporter l'association"
            aria-label={`Exporter ${row.name}`}
          >
            {exportingId === row.id ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Download />
            )}
          </Button>
          <Button variant="ghost" onClick={() => onView(row.id)}>
            <Eye />
          </Button>
          <Button variant="ghost" onClick={() => onEdit(row.id)}>
            <Pen />
          </Button>
          <Button variant="ghost" onClick={() => onRemove(row.id)}>
            <Trash className="text-destructive" />
          </Button>
        </div>
      );
    },
  },
];
