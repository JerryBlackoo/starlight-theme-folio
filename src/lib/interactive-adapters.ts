/**
 * Resolve explicit specialty declarations without loading source code or URLs.
 * The only navigable destinations belong to this application's authored demo.
 */
const localRoutes = {
  "visual-study": "/fixtures/visual-study/",
  "word-atlas": "/fixtures/word-atlas/",
  recitation: "/fixtures/recitation/",
} as const;

const labLocators = {
  index: "/lab/",
  "chapter-2": "/lab/chapter-2/",
  "chapter-3": "/lab/chapter-3/",
  "chapter-4": "/lab/chapter-4/",
  "chapter-5": "/lab/chapter-5/",
  "chapter-6": "/lab/chapter-6/",
  "chapter-7": "/lab/chapter-7/",
  "chapter-9": "/lab/chapter-9/",
  "chapter-10": "/lab/chapter-10/",
} as const;

type LocalRoute = (typeof localRoutes)[keyof typeof localRoutes];
type LabLocator = (typeof labLocators)[keyof typeof labLocators];

export type SpecialtyResolution =
  | { readonly status: "local"; readonly route: LocalRoute }
  | { readonly status: "reference-only"; readonly locator: LabLocator }
  | { readonly status: "unsupported" };

export function resolveInteractiveAdapter(input: unknown): SpecialtyResolution {
  if (typeof input !== "object" || input === null || Array.isArray(input))
    return { status: "unsupported" };
  // Intended for plain JSON declarations, not executable JS or custom objects.
  const prototype = Object.getPrototypeOf(input);
  if (prototype !== Object.prototype && prototype !== null) return { status: "unsupported" };
  const keys = Reflect.ownKeys(input);
  const kind = Object.getOwnPropertyDescriptor(input, "kind")?.value;
  if (typeof kind !== "string") return { status: "unsupported" };
  if (keys.length === 1 && Object.hasOwn(localRoutes, kind))
    return { status: "local", route: localRoutes[kind as keyof typeof localRoutes] };
  const source = Object.getOwnPropertyDescriptor(input, "source")?.value;
  if (
    keys.length === 2 &&
    kind === "algorithm-lab" &&
    typeof source === "string" &&
    Object.hasOwn(labLocators, source)
  )
    return { status: "reference-only", locator: labLocators[source as keyof typeof labLocators] };
  return { status: "unsupported" };
}
