import { useMemo, useState } from "react";
import { AddGarmentModal } from "./components/AddGarmentModal";
import { GarmentDetailModal } from "./components/GarmentDetailModal";
import { Header, type AppSection } from "./components/Header";
import { InventoryView } from "./components/InventoryView";
import { LaundryView } from "./components/LaundryView";
import { OutfitsView } from "./components/OutfitsView";
import { PlacesView } from "./components/PlacesView";
import { SettingsView } from "./components/SettingsView";
import { WorkspaceToolbar } from "./components/WorkspaceToolbar";
import { useWardrobe } from "./hooks/useWardrobe";
import type { Garment } from "./types";

export default function App() {
  const [section, setSection] = useState<AppSection>("inventory");
  const [addOpen, setAddOpen] = useState(false);
  const [selectedGarmentId, setSelectedGarmentId] = useState<string | null>(null);

  const wardrobe = useWardrobe();

  const selectedGarment = useMemo(() => {
    if (!selectedGarmentId) return null;
    return wardrobe.garments.find((g) => g.id === selectedGarmentId) ?? null;
  }, [selectedGarmentId, wardrobe.garments]);

  const scopedLaundryCount = useMemo(() => {
    const list =
      wardrobe.activeUserId === "all"
        ? wardrobe.garments
        : wardrobe.garments.filter(
            (g) => g.owner_id === wardrobe.activeUserId || g.owner_id === null,
          );
    return list.filter((g) =>
      ["dirty", "probablyDirty", "washing", "dryCleaner"].includes(g.state),
    ).length;
  }, [wardrobe.garments, wardrobe.activeUserId]);

  function openGarment(g: Garment) {
    setSelectedGarmentId(g.id);
  }

  return (
    <div className="min-h-dvh bg-[#F8F9FB] text-slate-900 transition-colors duration-150 dark:bg-[#0B0D11] dark:text-slate-100">
      <Header
        section={section}
        onSectionChange={setSection}
        onAddGarment={() => setAddOpen(true)}
        laundryCount={scopedLaundryCount}
      />

      <WorkspaceToolbar
        users={wardrobe.users}
        garments={wardrobe.garments}
        activeUserId={wardrobe.activeUserId}
        onSelectUser={wardrobe.setActiveUserId}
        theme={wardrobe.theme}
        onToggleTheme={wardrobe.toggleTheme}
        onOpenUserSettings={() => setSection("settings")}
      />

      <main className="mx-auto max-w-7xl px-4 pt-6 pb-24 sm:px-6 md:pb-12 lg:px-8">
        {section === "inventory" ? (
          <InventoryView
            garments={wardrobe.garments}
            places={wardrobe.places}
            users={wardrobe.users}
            activeUserId={wardrobe.activeUserId}
            searchIndex={wardrobe.searchIndex}
            loading={wardrobe.loading}
            error={wardrobe.error}
            onAddGarment={() => setAddOpen(true)}
            onOpenGarment={openGarment}
            onMarkWorn={(g) => void wardrobe.markWorn(g)}
            onToggleFavorite={(g) =>
              void wardrobe.updateGarment(
                g.id,
                { favorite: !g.favorite },
                g.favorite ? "Quitada de favoritos" : "Marcada como favorita",
              )
            }
            onBatchUpdate={wardrobe.batchUpdate}
          />
        ) : null}

        {section === "places" ? (
          <PlacesView
            places={wardrobe.places}
            garments={wardrobe.garments}
            activeUserId={wardrobe.activeUserId}
            onCreatePlace={wardrobe.createPlace}
            onUpdatePlace={wardrobe.updatePlace}
            onMovePlaceContents={wardrobe.movePlaceContents}
            onDeletePlace={wardrobe.deletePlace}
            onOpenGarment={openGarment}
          />
        ) : null}

        {section === "laundry" ? (
          <LaundryView
            garments={wardrobe.garments}
            activeUserId={wardrobe.activeUserId}
            onUpdateState={(id, state, feedback) =>
              wardrobe.updateGarment(id, { state }, feedback)
            }
            onBatchUpdate={(ids, patch, feedback) =>
              wardrobe.batchUpdate(ids, patch, feedback)
            }
            onOpenGarment={openGarment}
          />
        ) : null}

        {section === "outfits" ? (
          <OutfitsView
            outfits={wardrobe.outfits}
            garments={wardrobe.garments}
            places={wardrobe.places}
            users={wardrobe.users}
            activeUserId={wardrobe.activeUserId}
            onRefresh={() => wardrobe.refresh(true)}
            onToast={wardrobe.showToast}
            onOpenGarment={openGarment}
          />
        ) : null}

        {section === "settings" ? (
          <SettingsView
            users={wardrobe.users}
            stats={wardrobe.stats}
            events={wardrobe.events}
            onRefresh={() => wardrobe.refresh(true)}
            onToast={wardrobe.showToast}
          />
        ) : null}
      </main>

      <AddGarmentModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onCreated={() => wardrobe.refresh(true)}
        places={wardrobe.places}
        users={wardrobe.users}
        activeUserId={wardrobe.activeUserId}
      />

      <GarmentDetailModal
        garment={selectedGarment}
        places={wardrobe.places}
        users={wardrobe.users}
        events={wardrobe.events}
        onClose={() => setSelectedGarmentId(null)}
        onMarkWorn={wardrobe.markWorn}
        onUpdate={wardrobe.updateGarment}
        onDelete={wardrobe.deleteGarment}
      />

      {wardrobe.toast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-20 z-50 rounded-lg border border-slate-200 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg md:bottom-6 dark:border-slate-700 dark:bg-slate-100 dark:text-slate-900"
        >
          {wardrobe.toast}
        </div>
      ) : null}
    </div>
  );
}
