import { useQuery, useQueryClient } from "@tanstack/react-query";

import { toBody } from "../../api/admin";
import { api } from "../../api/client";
import { ResourceForm } from "../../components/dashboard/ResourceForm";
import type { FieldDef } from "../../components/dashboard/resources";

/** Profile and Site settings: one row each, edited in place. */
export function SingletonPage({
  resource,
  title,
  fields,
}: {
  resource: string;
  title: string;
  fields: FieldDef[];
}) {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin", resource],
    queryFn: () => api<Record<string, unknown>>(`/admin-api/${resource}/`),
  });
  if (!data) return <div aria-busy="true" />;
  return (
    <section aria-labelledby="single-title" className="max-w-3xl">
      <h1 id="single-title" className="font-display text-3xl font-bold">
        {title}
      </h1>
      <p className="mt-2 text-sm text-muted">
        Changes appear on the live site within a minute of saving.
      </p>
      <div className="mt-8">
        <ResourceForm
          key={String(data.updated_at)}
          fields={fields}
          initial={data}
          submitLabel="Save changes"
          onSubmit={async (changes) => {
            await api(`/admin-api/${resource}/`, { method: "PATCH", body: toBody(changes) });
            await qc.invalidateQueries({ queryKey: ["admin", resource] });
            await qc.invalidateQueries({ queryKey: ["public"] });
          }}
        />
      </div>
    </section>
  );
}
