export function compactText(value?: string | null): string | null {
  const text = value?.trim();
  return text ? text : null;
}

export function bullet(label: string, value?: string | number | null): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  const text = String(value).trim();
  return text ? `- ${label}：${text}` : null;
}

export function bulletList(title: string, values: string[]): string | null {
  const items = values.map((value) => value.trim()).filter(Boolean);
  return items.length ? `- ${title}：${items.join("、")}` : null;
}

export function numbered(values: string[]): string | null {
  const items = values.map((value) => value.trim()).filter(Boolean);
  return items.length ? items.map((value, index) => `${index + 1}. ${value}`).join("\n") : null;
}

export function section(title: string, lines: Array<string | null | undefined>): string | null {
  const body = lines.filter((line): line is string => Boolean(line?.trim())).join("\n");
  return body ? `## ${title}\n${body}` : null;
}

export function joinSections(sections: Array<string | null | undefined>): string {
  return sections.filter((item): item is string => Boolean(item?.trim())).join("\n\n");
}

export function formatDate(value?: Date | string | null): string | null {
  if (!value) {
    return null;
  }
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}

export function daysAgo(value?: Date | string): string {
  if (!value) {
    return "最近";
  }
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    return "最近";
  }
  const diffMs = Date.now() - date.getTime();
  const diffDays = Math.max(0, Math.floor(diffMs / 86400000));
  if (diffDays === 0) {
    return "今天";
  }
  return `${diffDays}天前`;
}
