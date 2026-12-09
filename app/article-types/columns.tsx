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
    accessorKey: "quantity",
    header: "Quantité",
    cell: (props) => {
      const row = props.row.original;
      return <> {formatWeight(row.quantity ?? 0)} </>;
    },
  },
  {
    accessorKey: "total_weight",
    header: "Poids",
    cell: (props) => {
      const row = props.row.original;
      return <> {formatWeight(row.total_weight ?? 0)} kg </>;
    },
  },
  {
    accessorKey: "total_volume",
    header: "Volume",
    cell: (props) => {
      const row = props.row.original;
      return <> {formatVolume(row.total_volume ?? 0)} m³ </>;
    },
  },
  {
    accessorKey: "total_value",
    header: "Valeur",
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
