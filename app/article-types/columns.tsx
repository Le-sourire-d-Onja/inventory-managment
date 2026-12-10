import { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Eye, Pen, Trash } from "lucide-react";
import { ArticleTypeDto } from "../api/article-types/dto/article-types.dto";
import { formatEuro, formatVolume, formatWeight } from "@/lib/utils";

export const columns = (
  onView: (id: string) => void,
  onEdit: (id: string) => void,
  onRemove: (id: string) => void,
): ColumnDef<ArticleTypeDto>[] => [
  {
    id: "name",
    accessorKey: "name",
    header: "Nom",
  },
  {
    accessorKey: "weight",
    header: "Poids unitaire",
    cell: (props) => {
      const row = props.row.original;
      return <> {formatWeight(row.weight)} kg </>;
    },
  },
  {
    accessorKey: "volume",
    header: "Volume unitaire",
    cell: (props) => {
      const row = props.row.original;
      return <> {formatVolume(row.volume)} m³ </>;
    },
  },
  {
    accessorKey: "value",
    header: "Valeur unitaire",
    cell: (props) => {
      const row = props.row.original;
      return <> {formatEuro(row.value)} </>;
    },
  },
  {
    accessorKey: "quantity",
    header: "Quantité en stock",
    cell: (props) => {
      const row = props.row.original;
      return <> {formatWeight(row.quantity ?? 0)} </>;
    },
  },
  {
    accessorKey: "total_value",
    header: "Valeur du stock",
    cell: (props) => {
      const row = props.row.original;
      return <> {formatEuro(row.total_value ?? 0)} </>;
    },
  },
  {
    id: "actions",
    cell: (props) => {
      const row = props.row.original;
      return (
        <div className="flex justify-end gap-1">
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
