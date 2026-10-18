// "use client";

// import { useState } from "react";
// import Link from "next/link";
// import { notFound, useParams, useRouter } from "next/navigation";
// import { Check, Clock3, Copy, KeyRound, Plus, Trash2, X } from "lucide-react";
// import { toast } from "sonner";

// import { useDashboard } from "@/components/dashboard/dashboard-provider";
// import { ScheduleDialog } from "@/components/dashboard/schedule-dialog";
// import { StatusBadge } from "@/components/dashboard/status-badge";
// import { Button } from "@/components/ui/button";
// import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
// import { Input } from "@/components/ui/input";
// import { Label } from "@/components/ui/label";
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
// import { Slider } from "@/components/ui/slider";
// import { Switch } from "@/components/ui/switch";
// import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
// import { Textarea } from "@/components/ui/textarea";
// import { cn } from "@/lib/utils";
// import { DEFAULT_MESSAGE, defaultRules, evaluate, fallbackLabel, type Draft, type Fallback, type Rule, type TestUser } from "@/lib/evaluate";
// import type { Flag } from "@/lib/flags";

// const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n || 0)));
// const card = "rounded-2xl border bg-background p-6";

// function Pick({ value, onChange, options, className, label }: { value: string; onChange: (v: string) => void; options: string[]; className?: string; label: string }) {
//   return (
//     <Select value={value} onValueChange={onChange}>
//       <SelectTrigger aria-label={label} className={cn("h-10", className)}><SelectValue /></SelectTrigger>
//       <SelectContent>{options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
//     </Select>
//   );
// }

// export default function FlagDetailPage() {
//   const { key } = useParams<{ key: string }>();
//   const { flags } = useDashboard();
//   const flag = flags.find((f) => f.key === key);
//   if (!flag) notFound();
//   return <FlagEditor key={flag.key} flag={flag} />;
// }

// function FlagEditor({ flag }: { flag: Flag }) {
//   const router = useRouter();
//   const { env, setEnv, updateFlag, deleteFlag } = useDashboard();
//   const envName = env === "prod" ? "Production" : "Development";

//   const initial: Draft = {
//     on: flag.status === "ON",
//     rollout: flag.rollout,
//     fallback: "maintenance",
//     message: DEFAULT_MESSAGE,
//     backAt: "",
//     rules: flag.key === "new-checkout" ? defaultRules : [],
//     testers: ["qa@northstar.io", "usr_8421"],
//   };
//   const [saved, setSaved] = useState<Draft>(initial);
//   const [draft, setDraft] = useState<Draft>(initial);
//   const [confirmOff, setConfirmOff] = useState(false);
//   const [schedule, setSchedule] = useState(false);
//   const [deleting, setDeleting] = useState(false);
//   const [testerInput, setTesterInput] = useState("");
//   const [testUser, setTestUser] = useState<TestUser>({ userId: "usr_1098", country: "United States", plan: "Pro" });
//   const [tested, setTested] = useState(false);

//   const patch = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));
//   const patchRule = (id: string, p: Partial<Rule>) => patch({ rules: draft.rules.map((r) => (r.id === id ? { ...r, ...p } : r)) });
//   const dirty = JSON.stringify(saved) !== JSON.stringify(draft);
//   const fallbackName = fallbackLabel[draft.fallback];
//   const result = tested ? evaluate(draft, testUser, flag.key) : null;

//   const changes = [
//     saved.on !== draft.on && `Status: ${saved.on ? "ON" : "OFF"} → ${draft.on ? "ON" : "OFF"}`,
//     saved.rollout !== draft.rollout && `Rollout: ${saved.rollout}% → ${draft.rollout}%`,
//     saved.fallback !== draft.fallback && `Fallback: ${fallbackLabel[saved.fallback]} → ${fallbackName}`,
//     JSON.stringify(saved.rules) !== JSON.stringify(draft.rules) && "Rules updated",
//     (saved.message !== draft.message || saved.backAt !== draft.backAt || JSON.stringify(saved.testers) !== JSON.stringify(draft.testers)) && "Details updated",
//   ].filter(Boolean) as string[];

//   function save() {
//     setSaved(draft);
//     updateFlag(flag.key, { status: draft.on ? "ON" : "OFF", rollout: draft.rollout });
//     toast.success(`Changes saved to ${envName}`);
//   }

//   function addTester() {
//     const v = testerInput.trim();
//     if (v && !draft.testers.includes(v)) patch({ testers: [...draft.testers, v] });
//     setTesterInput("");
//   }

//   const options: { id: Fallback; title: string; text: string }[] = [
//     { id: "maintenance", title: "Maintenance page", text: "Show a clear status message" },
//     { id: "old", title: "Old design", text: "Return to the previous version" },
//     { id: "custom", title: "Custom", text: "Use a custom variant key" },
//   ];

//   return (
//     <div className="pb-28">
//       {/* Header */}
//       <div className="border-b bg-background px-4 pt-8 sm:px-8">
//         <div className="mx-auto max-w-[1200px]">
//           <nav className="text-sm text-muted-foreground">
//             <Link href="/flags" className="hover:text-foreground">Flags</Link> <span>/</span> <span>{flag.name}</span>
//           </nav>
//           <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
//             <div>
//               <div className="flex items-center gap-3">
//                 <h1 className="text-[28px] font-semibold tracking-tight">{flag.name}</h1>
//                 <StatusBadge tone={draft.on ? "success" : "neutral"}>{draft.on ? "ON" : "OFF"}</StatusBadge>
//               </div>
//               <p className="mt-1 flex items-center gap-1.5 font-mono text-sm text-muted-foreground">
//                 {flag.key}
//                 <button
//                   aria-label="Copy flag key"
//                   className="rounded p-1 hover:bg-muted hover:text-foreground"
//                   onClick={async () => { try { await navigator.clipboard.writeText(flag.key); toast.success("Flag key copied"); } catch { toast.error("Couldn't copy the key"); } }}
//                 >
//                   <Copy className="size-[15px]" strokeWidth={1.5} />
//                 </button>
//               </p>
//             </div>
//             <div className="flex items-center gap-4 rounded-xl border bg-muted/30 px-4 py-3">
//               <span className="text-sm">
//                 <b className="block font-medium">{draft.on ? "Flag is on" : "Flag is off"}</b>
//                 <small className="text-xs text-muted-foreground">{draft.on ? "Users may receive the new version" : "Users receive the fallback"}</small>
//               </span>
//               <Switch aria-label={`Toggle ${flag.name}`} checked={draft.on} onCheckedChange={(v) => (v ? patch({ on: true }) : setConfirmOff(true))} />
//             </div>
//           </div>
//           <div className="mt-6 flex gap-6" role="tablist" aria-label="Environment">
//             {(["dev", "prod"] as const).map((e) => (
//               <button
//                 key={e}
//                 role="tab"
//                 aria-selected={env === e}
//                 onClick={() => setEnv(e)}
//                 className={cn("-mb-px flex items-center gap-2 border-b-2 border-transparent pb-3 text-sm font-medium text-muted-foreground hover:text-foreground", env === e && "border-primary text-foreground")}
//               >
//                 {e === "dev" ? "Development" : "Production"}
//                 {e === "prod" && <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-700 dark:text-emerald-400">Live</span>}
//               </button>
//             ))}
//           </div>
//         </div>
//       </div>

//       <div className="mx-auto grid max-w-[1200px] gap-6 px-4 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_340px]">
//         <div className="space-y-6">
//           {/* When OFF */}
//           <section className={card}>
//             <div className="flex flex-wrap items-start justify-between gap-3">
//               <div><h2 className="text-lg font-semibold">When OFF, show</h2><p className="mt-1 text-sm text-muted-foreground">Choose the safe experience users see when this flag is disabled.</p></div>
//               <Button variant="outline" onClick={() => setSchedule(true)}><Clock3 className="size-[18px]" strokeWidth={1.5} /> Schedule maintenance</Button>
//             </div>
//             <div className="mt-5 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Fallback experience">
//               {options.map((o) => (
//                 <button key={o.id} role="radio" aria-checked={draft.fallback === o.id} onClick={() => patch({ fallback: o.id })}
//                   className={cn("rounded-xl border p-4 text-left transition-colors hover:bg-muted/50", draft.fallback === o.id && "border-primary bg-primary/5 ring-1 ring-primary")}>
//                   <span className={cn("mb-3 flex size-4 items-center justify-center rounded-full border", draft.fallback === o.id && "border-primary")}>
//                     {draft.fallback === o.id && <span className="size-2 rounded-full bg-primary" />}
//                   </span>
//                   <b className="block text-sm font-medium">{o.title}</b>
//                   <small className="text-xs text-muted-foreground">{o.text}</small>
//                 </button>
//               ))}
//             </div>
//             {draft.fallback === "maintenance" && (
//               <div className="mt-5 space-y-4 border-t pt-5">
//                 <div className="space-y-2"><Label htmlFor="msg">Message</Label><Textarea id="msg" value={draft.message} onChange={(e) => patch({ message: e.target.value })} /></div>
//                 <div className="grid gap-4 sm:grid-cols-2">
//                   <div className="space-y-2"><Label htmlFor="back">Back at (optional)</Label><Input id="back" type="datetime-local" value={draft.backAt} onChange={(e) => patch({ backAt: e.target.value })} /></div>
//                   <div className="rounded-xl border bg-muted/40 p-4 text-sm"><span className="text-xs font-medium text-muted-foreground">Preview</span><b className="mt-1 block">We&apos;ll be right back</b><p className="mt-0.5 text-muted-foreground">{draft.message}</p></div>
//                 </div>
//               </div>
//             )}
//           </section>

//           {/* Rollout */}
//           <section className={card}>
//             <div className="flex flex-wrap items-start justify-between gap-3">
//               <div><h2 className="text-lg font-semibold">Rollout</h2><p className="mt-1 text-sm text-muted-foreground">Release gradually to reduce risk.</p></div>
//               <StatusBadge tone="blue">Consistent per user</StatusBadge>
//             </div>
//             <div className="mt-6 flex items-center gap-5">
//               <div className="flex-1">
//                 <Slider min={0} max={100} step={1} value={[draft.rollout]} onValueChange={([v]) => patch({ rollout: v })} aria-label="Rollout percentage" />
//                 <div className="mt-2 flex justify-between text-xs text-muted-foreground"><span>0%</span><span>100%</span></div>
//               </div>
//               <div className="relative w-24">
//                 <Input type="number" min={0} max={100} value={draft.rollout} onChange={(e) => patch({ rollout: clamp(Number(e.target.value)) })} className="pr-8" aria-label="Rollout percentage value" />
//                 <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">%</span>
//               </div>
//             </div>
//             <p className="mt-4 text-sm text-muted-foreground"><b className="text-foreground">{draft.rollout}%</b> of users will see the new version. The same user always gets the same result.</p>
//           </section>

//           {/* Rules */}
//           <section className={card}>
//             <div className="flex flex-wrap items-start justify-between gap-3">
//               <div><h2 className="text-lg font-semibold">Rules</h2><p className="mt-1 text-sm text-muted-foreground">Rules are checked in order. The first match wins.</p></div>
//               <Button variant="outline" onClick={() => patch({ rules: [...draft.rules, { id: crypto.randomUUID(), attribute: "country", op: "is", value: "", result: "New version" }] })}>
//                 <Plus className="size-[18px]" strokeWidth={1.5} /> Add rule
//               </Button>
//             </div>
//             {draft.rules.length === 0 && <p className="mt-5 rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">No rules yet. Everyone follows the rollout above.</p>}
//             <div className="mt-5 space-y-2">
//               {draft.rules.map((r, i) => (
//                 <div key={r.id} className="flex flex-wrap items-center gap-2 rounded-xl border bg-muted/20 p-2.5">
//                   <span className="flex size-6 items-center justify-center rounded-full bg-muted text-xs font-semibold">{i + 1}</span>
//                   <Pick label="Attribute" value={r.attribute} onChange={(v) => patchRule(r.id, { attribute: v as Rule["attribute"] })} options={["country", "plan", "userId"]} className="w-28" />
//                   <Pick label="Operator" value={r.op} onChange={(v) => patchRule(r.id, { op: v as Rule["op"] })} options={["is", "is one of", "contains"]} className="w-32" />
//                   <Input aria-label="Value" className="h-10 min-w-32 flex-1" value={r.value} placeholder="Value" onChange={(e) => patchRule(r.id, { value: e.target.value })} />
//                   <span className="text-sm text-muted-foreground">then</span>
//                   <Pick label="Result" value={r.result} onChange={(v) => patchRule(r.id, { result: v as Rule["result"] })} options={["New version", "Fallback", "Maintenance"]} className="w-36" />
//                   <Button variant="ghost" size="icon" aria-label={`Remove rule ${i + 1}`} className="text-muted-foreground hover:text-destructive" onClick={() => patch({ rules: draft.rules.filter((x) => x.id !== r.id) })}>
//                     <Trash2 className="size-[18px]" strokeWidth={1.5} />
//                   </Button>
//                 </div>
//               ))}
//             </div>
//             <div className="mt-6 border-t pt-5">
//               <h3 className="text-sm font-semibold">Testers who can bypass maintenance</h3>
//               <p className="mt-0.5 text-sm text-muted-foreground">These users always see the new version during maintenance.</p>
//               <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border p-2">
//                 {draft.testers.map((t) => (
//                   <span key={t} className="inline-flex items-center gap-1 rounded-full bg-muted py-1 pl-3 pr-1.5 text-sm">
//                     {t}
//                     <button aria-label={`Remove ${t}`} className="rounded-full p-0.5 hover:bg-background" onClick={() => patch({ testers: draft.testers.filter((x) => x !== t) })}><X className="size-3.5" /></button>
//                   </span>
//                 ))}
//                 <input
//                   value={testerInput}
//                   onChange={(e) => setTesterInput(e.target.value)}
//                   onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTester(); } }}
//                   onBlur={addTester}
//                   placeholder="Email or user ID…"
//                   aria-label="Add tester"
//                   className="min-w-40 flex-1 bg-transparent px-2 py-1 text-sm outline-none"
//                 />
//               </div>
//             </div>
//           </section>

//           {/* Danger zone */}
//           <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-destructive/30 p-6">
//             <div><h2 className="text-lg font-semibold text-destructive">Danger zone</h2><p className="mt-1 text-sm text-muted-foreground">Permanently delete this flag and its history from every environment.</p></div>
//             <Button variant="destructive" onClick={() => setDeleting(true)}>Delete flag</Button>
//           </section>
//         </div>

//         {/* Aside */}
//         <aside className="space-y-4 lg:sticky lg:top-24 lg:h-fit">
//           <div className={card}>
//             <Tabs defaultValue="summary">
//               <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="summary">Summary</TabsTrigger><TabsTrigger value="test">Test it</TabsTrigger></TabsList>
//               <TabsContent value="summary" className="mt-5">
//                 <div className="flex items-center justify-between"><span className="text-xs font-medium text-muted-foreground">Live result</span><StatusBadge tone={draft.on ? "success" : "neutral"}>{draft.on ? "NEW VERSION" : fallbackName.toUpperCase()}</StatusBadge></div>
//                 <p className="mt-3 text-sm">{draft.on ? `${draft.rollout}% of users will see the new version.` : `Everyone except testers will see the ${fallbackName.toLowerCase()}.`}</p>
//                 <dl className="mt-4 space-y-2.5 text-sm">
//                   {[["Environment", <span key="e" className="flex items-center gap-2">{env === "prod" && <span className="size-1.5 rounded-full bg-emerald-500" />}{envName}</span>], ["Flag status", draft.on ? "ON" : "OFF"], ["Rollout", `${draft.rollout}%`], ["Fallback", fallbackName]].map(([k, v], i) => (
//                     <div key={i} className="flex justify-between"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>
//                   ))}
//                 </dl>
//               </TabsContent>
//               <TabsContent value="test" className="mt-5 space-y-4">
//                 <p className="text-sm text-muted-foreground">Results update against your current draft.</p>
//                 <div className="space-y-2"><Label htmlFor="t-user">User ID</Label><Input id="t-user" value={testUser.userId} onChange={(e) => setTestUser({ ...testUser, userId: e.target.value })} /></div>
//                 <div className="space-y-2"><Label>Country</Label><Pick label="Country" value={testUser.country} onChange={(v) => setTestUser({ ...testUser, country: v })} options={["United States", "Canada", "United Kingdom", "Germany"]} className="w-full" /></div>
//                 <div className="space-y-2"><Label>Plan</Label><Pick label="Plan" value={testUser.plan} onChange={(v) => setTestUser({ ...testUser, plan: v })} options={["Free", "Pro", "Enterprise"]} className="w-full" /></div>
//                 <Button variant="outline" className="w-full" onClick={() => setTested(true)}>Evaluate user</Button>
//                 {result && (
//                   <div className="flex gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5" role="status">
//                     <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white"><Check className="size-4" /></span>
//                     <div className="text-sm"><small className="text-xs font-medium text-muted-foreground">Result</small><b className="block font-semibold">{result.variant}</b><p className="text-muted-foreground">{result.reason}</p></div>
//                   </div>
//                 )}
//               </TabsContent>
//             </Tabs>
//           </div>
//           <div className="flex gap-3 rounded-2xl border bg-muted/30 p-4 text-sm">
//             <KeyRound className="mt-0.5 size-5 shrink-0 text-muted-foreground" strokeWidth={1.5} />
//             <div><b className="font-medium">Using this flag</b><p className="mt-0.5 text-muted-foreground">Evaluate with key <code className="rounded bg-muted px-1 font-mono text-xs text-foreground">{flag.key}</code></p><Link href="/docs" className="mt-2 inline-block font-medium text-primary hover:underline">View integration guide →</Link></div>
//           </div>
//         </aside>
//       </div>

//       {/* Save bar */}
//       <div className={cn("fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 px-4 py-3 backdrop-blur transition-transform duration-200 sm:px-8 lg:left-64", dirty ? "translate-y-0" : "pointer-events-none translate-y-full")} aria-hidden={!dirty}>
//         <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4">
//           <div className="flex items-center gap-3 text-sm"><span className="size-2 rounded-full bg-amber-500" /><span><b className="block font-medium">Unsaved changes</b><small className="text-xs text-muted-foreground">{changes.join(" · ")}</small></span></div>
//           <div className="flex gap-2">
//             <Button variant="ghost" tabIndex={dirty ? 0 : -1} onClick={() => { setDraft(saved); toast("Changes discarded"); }}>Discard</Button>
//             <Button tabIndex={dirty ? 0 : -1} onClick={save}>Save changes</Button>
//           </div>
//         </div>
//       </div>

//       {/* Turn off */}
//       <Dialog open={confirmOff} onOpenChange={setConfirmOff}>
//         <DialogContent>
//           <DialogHeader><DialogTitle>Turn off {flag.name}?</DialogTitle><DialogDescription className="sr-only">Confirm turning this flag off.</DialogDescription></DialogHeader>
//           <div className="flex gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm">
//             <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-white">!</span>
//             <p>After you save, {envName} users will see the {fallbackName.toLowerCase()}. You can turn the flag back on at any time.</p>
//           </div>
//           <DialogFooter><Button variant="outline" onClick={() => setConfirmOff(false)}>Cancel</Button><Button variant="destructive" onClick={() => { patch({ on: false }); setConfirmOff(false); }}>Turn flag off</Button></DialogFooter>
//         </DialogContent>
//       </Dialog>

//       {/* Delete */}
//       <Dialog open={deleting} onOpenChange={setDeleting}>
//         <DialogContent>
//           <DialogHeader><DialogTitle>Delete {flag.name}?</DialogTitle><DialogDescription>This permanently removes the flag and its history from every environment. This can&apos;t be undone.</DialogDescription></DialogHeader>
//           <DialogFooter><Button variant="outline" onClick={() => setDeleting(false)}>Cancel</Button><Button variant="destructive" onClick={() => { deleteFlag(flag.key); toast.success("Flag deleted"); router.push("/flags"); }}>Delete flag</Button></DialogFooter>
//         </DialogContent>
//       </Dialog>

//       <ScheduleDialog open={schedule} onOpenChange={setSchedule} onSchedule={(d) => { setSchedule(false); toast.success(`Maintenance scheduled for ${d}`); }} />
//     </div>
//   );
// }