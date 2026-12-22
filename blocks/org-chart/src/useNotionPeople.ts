import { useMemo } from "react"
import { NotionDataSource } from "@notionhq/custom-blocks/data-sources"
import { useQuerySubscription } from "@notionhq/custom-blocks/react"
import type { OrgDataState, Person, PersonIcon } from "./types"

const query = NotionDataSource.fromKey("people").createQuery()
export function useNotionPeople(): OrgDataState {
  const result = useQuerySubscription(query, { limit: 999 })
  return useMemo(() => {
    if (result.status === "loading") return { status: "loading" }
    if (result.status === "error" || result.hasMore) return { status: "unbound" }
    const people: Person[] = []
    for (const { page, data } of result.items) {
      const name = data.getPropertyByKey("name"), role = data.getPropertyByKey("role"), reports = data.getPropertyByKey("reportsTo")
      // Do not turn an unreadable reporting relationship into a false root.
      if (!name || !role || !reports || name.restricted || role.restricted || reports.restricted || name.type !== "title" || role.type !== "rich_text" || reports.type !== "relation") return { status: "unbound" }
      const label = name.title.map(x => x.plainText).join("").trim()
      if (!label) continue
      people.push({ id: page.target.pageId, name: label, role: role.richText.map(x=>x.plainText).join("").trim(), managerIds: reports.relation.map(x => x.id), icon: toPersonIcon(data.icon) ?? undefined })
    }
    return people.length ? { status: "ready", people } : { status: "empty" }
  }, [result])
}
function toPersonIcon(icon: unknown): PersonIcon | null {
  if (!icon || typeof icon !== "object" || !("type" in icon)) return null
  if (icon.type === "emoji" && "emoji" in icon && typeof icon.emoji === "string") return { type: "emoji", emoji: icon.emoji }
  if (icon.type === "external" && "external" in icon && icon.external && typeof icon.external === "object" && "url" in icon.external && typeof icon.external.url === "string") return { type: "url", url: icon.external.url }
  if (icon.type === "file" && "file" in icon && icon.file && typeof icon.file === "object" && "url" in icon.file && typeof icon.file.url === "string") return { type: "url", url: icon.file.url }
  return null
}
