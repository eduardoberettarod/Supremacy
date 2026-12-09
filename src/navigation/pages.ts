import type { Href } from "expo-router";

export type PageId =
  | "dashboard"
  | "financas"
  | "saude"
  | "produtividade"
  | "projetos"
  | "estudos"
  | "diario"
  | "documentos";

export type AppPage = {
  id: PageId;
  label: string;
  href: Href;
  routeSegment?: string;
};

// Dashboard global: página inicial independente. NÃO é um módulo e não participa do double tap.
export const DASHBOARD_PAGE: AppPage = {
  id: "dashboard",
  label: "Dashboard global",
  href: "/",
};

// Ordem estabelecida dos módulos (usada no dropdown e na navegação circular do double tap).
export const MODULES: readonly AppPage[] = [
  { id: "financas", label: "Finanças", routeSegment: "finances", href: "/screens/finances" },
  { id: "saude", label: "Saúde", routeSegment: "health", href: "/screens/health" },
  {
    id: "produtividade",
    label: "Produtividade",
    routeSegment: "productivity",
    href: "/screens/productivity",
  },
  { id: "projetos", label: "Projetos", routeSegment: "projects", href: "/screens/projects" },
  { id: "estudos", label: "Estudos", routeSegment: "studies", href: "/screens/studies" },
  { id: "diario", label: "Diário pessoal", routeSegment: "diary", href: "/screens/diary" },
  { id: "documentos", label: "Documentos", routeSegment: "documents", href: "/screens/documents" },
];

// Resolve diretamente as rotas aninhadas em /screens. Qualquer rota desconhecida cai no Dashboard.
export function getPageFromPathname(pathname: string): AppPage {
  const segments = pathname.split("/").filter(Boolean);
  const [group, segment] = segments;
  if (group !== "screens" || !segment) return DASHBOARD_PAGE;
  return MODULES.find((page) => page.routeSegment === segment) ?? DASHBOARD_PAGE;
}

// Próximo módulo na ordem, de forma circular. Se estiver no Dashboard, retorna o primeiro módulo.
export function getNextModule(currentId: PageId): AppPage {
  const index = MODULES.findIndex((page) => page.id === currentId);
  if (index === -1) return MODULES[0];
  return MODULES[(index + 1) % MODULES.length];
}
