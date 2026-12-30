import React, { Suspense, lazy } from "react";
import { AppProvider, useApp } from "./context/AppContext";
import { TopHeader } from "./components/TopHeader";
import { CommandRail } from "./components/CommandRail";
import { DiscoverView } from "./components/DiscoverView";
import { CompareDock, MobileBottomNav } from "./components/CompareDock";
import { GlossaryPopover } from "./components/TermText";
import { QuizModal } from "./components/QuizModal";
import { ShortlistDrawer } from "./components/ShortlistDrawer";
import { BASE, IS_STATIC } from "./lib/env";
import { ErrorBoundary } from "./components/ErrorBoundary";

// V5 Route, Drawer & Modal Code-Splitting (keeps initial bundle ultra-fast & <500kB)
const PrinterInspector = lazy(() =>
  import("./components/PrinterInspector").then((m) => ({ default: m.PrinterInspector }))
);
const CatalogView = lazy(() => import("./components/CatalogView").then((m) => ({ default: m.CatalogView })));
const CompareMatrixView = lazy(() =>
  import("./components/CompareMatrixView").then((m) => ({ default: m.CompareMatrixView }))
);
const DealsAndFilamentsView = lazy(() =>
  import("./components/DealsAndFilamentsView").then((m) => ({ default: m.DealsAndFilamentsView }))
);
const BrandsView = lazy(() => import("./components/BrandsView").then((m) => ({ default: m.BrandsView })));
const MyGarageView = lazy(() => import("./components/MyGarageView").then((m) => ({ default: m.MyGarageView })));
const CalculatorsView = lazy(() =>
  import("./components/CalculatorsView").then((m) => ({ default: m.CalculatorsView }))
);
const LearnHubView = lazy(() => import("./components/LearnHubView").then((m) => ({ default: m.LearnHubView })));
const SoftwareLinksView = lazy(() =>
  import("./components/SoftwareLinksView").then((m) => ({ default: m.SoftwareLinksView }))
);
const AdminEditorModal = lazy(() =>
  import("./components/AdminEditorModal").then((m) => ({ default: m.AdminEditorModal }))
);
const TunnelShareModal = lazy(() =>
  import("./components/TunnelShareModal").then((m) => ({ default: m.TunnelShareModal }))
);
const SyncChangelogModal = lazy(() =>
  import("./components/SyncChangelogModal").then((m) => ({ default: m.SyncChangelogModal }))
);
const MethodologyModal = lazy(() =>
  import("./components/MethodologyModal").then((m) => ({ default: m.MethodologyModal }))
);
const CommandPalette = lazy(() =>
  import("./components/CommandPalette").then((m) => ({ default: m.CommandPalette }))
);

const ViewFallback: React.FC = () => (
  <div className="space-y-4 animate-pulse py-4">
    <div className="h-28 rounded-lg lab-panel" />
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="h-56 rounded-lg lab-panel" />
      <div className="h-56 rounded-lg lab-panel" />
      <div className="h-56 rounded-lg lab-panel" />
    </div>
  </div>
);

const Shell: React.FC = () => {
  const {
    loading,
    error,
    activeTab,
    reloadBootstrap,
    meta,
    country,
    toast,
    setMethodologyOpen,
    setSyncOpen,
    adminOpen,
    tunnelOpen,
    syncOpen,
    methodologyOpen,
    paletteOpen,
    inspectedSlug,
  } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)]">
      <TopHeader />

      <div className="flex-1 flex max-w-[2400px] w-full mx-auto">
        <CommandRail />

        <main className="flex-1 min-w-0 px-3 sm:px-5 lg:px-6 py-4 sm:py-5 pb-28 md:pb-24">
          {loading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-36 rounded-lg lab-panel" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-24 rounded-lg lab-panel" />
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-80 rounded-lg lab-panel" />
                ))}
              </div>
            </div>
          ) : error ? (
            <div className="lab-panel rounded-lg p-8 text-center space-y-3 max-w-lg mx-auto mt-10">
              <h2 className="text-lg font-extrabold text-[var(--red)]">The printer data did not load</h2>
              <p className="text-xs text-[var(--muted)]">{error}</p>
              <button
                type="button"
                onClick={reloadBootstrap}
                className="px-4 py-2 rounded bg-[var(--orange)] text-white font-bold text-xs"
              >
                Try again
              </button>
            </div>
          ) : (
            <>
              <Suspense fallback={<ViewFallback />}>
                {activeTab === "discover" && <DiscoverView />}
                {activeTab === "catalog" && <CatalogView />}
                {activeTab === "compare" && <CompareMatrixView />}
                {activeTab === "deals" && <DealsAndFilamentsView />}
                {activeTab === "brands" && <BrandsView />}
                {activeTab === "garage" && <MyGarageView />}
                {activeTab === "calculators" && <CalculatorsView />}
                {activeTab === "learn" && <LearnHubView />}
                {activeTab === "software" && <SoftwareLinksView />}
              </Suspense>

              <footer className="mt-10 pt-5 border-t border-[var(--line)] text-[11px] text-[var(--muted)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <strong className="text-[var(--ink)]">PRINTRIX</strong> — COMPARE. CREATE. PRINT. · Global 3D Printer Precision Lab ({meta.totalPrinters} models · data recorded {meta.catalogUpdated})
                </div>
                <div className="flex flex-wrap items-center gap-3 font-mono-tech">
                  <button type="button" onClick={() => setMethodologyOpen(true)} className="hover:text-[var(--orange)] underline decoration-dotted">
                    Methodology
                  </button>
                  {IS_STATIC ? (
                    <a href={`${BASE}about/`} className="hover:text-[var(--cyan)] underline decoration-dotted">
                      About the data
                    </a>
                  ) : (
                    <>
                      <button type="button" onClick={() => setSyncOpen(true)} className="hover:text-[var(--cyan)] underline decoration-dotted">
                        Live Updates
                      </button>
                      <a href="/api/docs" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--cyan)]">
                        API Docs
                      </a>
                      <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--ink)]">
                        Sitemap
                      </a>
                    </>
                  )}
                  <span>
                    {country.code} ({country.currency})
                  </span>
                </div>
              </footer>
            </>
          )}
        </main>
      </div>

      {/* Overlays & Persistent Docks */}
      <CompareDock />
      <MobileBottomNav />
      <GlossaryPopover />
      <QuizModal />
      <ShortlistDrawer />

      {/* Lazy-Loaded Drawer, Modals & Ctrl+K Command Palette */}
      <Suspense fallback={null}>
        {inspectedSlug && <PrinterInspector />}
        {paletteOpen && <CommandPalette />}
        {adminOpen && <AdminEditorModal />}
        {tunnelOpen && <TunnelShareModal />}
        {syncOpen && <SyncChangelogModal />}
        {methodologyOpen && <MethodologyModal />}
      </Suspense>

      {/* Toast feedback */}
      {toast && (
        <div
          role="status"
          className="fixed top-16 right-4 z-50 px-3.5 py-2 rounded-lg bg-[var(--dock-bg)] text-[var(--dock-ink)] border border-[var(--orange)]/60 shadow-xl font-mono-tech text-xs font-bold"
        >
          {toast}
        </div>
      )}
    </div>
  );
};

export const App: React.FC = () => (
  <ErrorBoundary>
    <AppProvider>
      <Shell />
    </AppProvider>
  </ErrorBoundary>
);

export default App;
