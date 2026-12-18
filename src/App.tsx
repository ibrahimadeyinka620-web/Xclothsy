import { useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { TopNav } from './components/TopNav';
import { SAMPLE_DESIGNERS } from './data/sampleCatalog';
import { CustomRequestPage } from './screens/CustomRequestPage';
import { DesignerProfilePage } from './screens/DesignerProfilePage';
import { DiscoverPage } from './screens/DiscoverPage';
import { DesignerPreviewPage } from './screens/DesignerPreviewPage';
import { HomePage } from './screens/HomePage';
import { TryOnPage } from './screens/TryOnPage';
import {
  AppScreen,
  CustomRequestDraft,
  SampleDesign,
  TryOnResult,
  UploadedImageAsset,
} from './types/fashion';
import { serializeDraftsForStorage } from './utils/fashionLogic';

const DRAFTS_STORAGE_KEY = 'skillshow_fashion_request_drafts_v1';

function loadSavedDrafts(): CustomRequestDraft[] {
  try {
    const raw = window.localStorage.getItem(DRAFTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeScreen, setActiveScreen] = useState<AppScreen>('home');
  const [selectedDesignerId, setSelectedDesignerId] = useState<string>(
    SAMPLE_DESIGNERS[0].id
  );
  const [requestDesignerId, setRequestDesignerId] = useState<string>('open-brief');
  const [requestPromptNote, setRequestPromptNote] = useState<string | undefined>(
    undefined
  );

  const [personPhoto, setPersonPhoto] = useState<UploadedImageAsset | null>(null);
  const [garmentReference, setGarmentReference] =
    useState<UploadedImageAsset | null>(null);
  const [tryOnResult, setTryOnResult] = useState<TryOnResult | null>(null);

  const [drafts, setDrafts] = useState<CustomRequestDraft[]>(loadSavedDrafts);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  useEffect(() => {
    try {
      const storageSafeDrafts = serializeDraftsForStorage(drafts);
      window.localStorage.setItem(
        DRAFTS_STORAGE_KEY,
        JSON.stringify(storageSafeDrafts)
      );
      setStorageWarning(null);
    } catch {
      setStorageWarning(
        'Your browser could not save request drafts to local storage. Your drafts remain visible during this session only.'
      );
    }
  }, [drafts]);

  const openScreen = (screen: AppScreen) => {
    setActiveScreen(screen);
    window.scrollTo(0, 0);
  };

  const handleDirectNavigate = (screen: AppScreen) => {
    if (screen === 'request') {
      setRequestDesignerId('open-brief');
      setRequestPromptNote(undefined);
    }
    openScreen(screen);
  };

  const handleSetPersonPhoto = (asset: UploadedImageAsset | null) => {
    setPersonPhoto(asset);
    setTryOnResult(null);
  };

  const handleSetGarmentReference = (asset: UploadedImageAsset | null) => {
    setGarmentReference(asset);
    setTryOnResult(null);
  };

  const handleTryOnDesign = (design: SampleDesign) => {
    handleSetGarmentReference({
      id: design.id,
      sourceType: 'sample-reference',
      name: `${design.title} (Sample)`,
      mimeType: 'image/jpeg',
      sizeBytes: 0,
      previewUrl: design.imageUrl,
    });
    setRequestDesignerId(design.designerId);
    setRequestPromptNote(undefined);
    openScreen('try-on');
  };

  const handleSelectDesigner = (designerId: string) => {
    setSelectedDesignerId(designerId);
    openScreen('designer');
  };

  const handleStartCustomRequest = (designerId?: string, optionName?: string) => {
    setRequestDesignerId(designerId || 'open-brief');
    setRequestPromptNote(
      optionName ? `Interested in commissioning: ${optionName}. ` : undefined
    );
    openScreen('request');
  };

  const handleProceedFromTryOn = (fitPreferenceNote: string) => {
    if (garmentReference?.sourceType !== 'sample-reference') {
      setRequestDesignerId('open-brief');
    }
    setRequestPromptNote(fitPreferenceNote);
    openScreen('request');
  };

  const handleSaveDraft = (draft: CustomRequestDraft) => {
    setDrafts((prev) => [draft, ...prev]);
  };

  const handleDeleteDraft = (id: string) => {
    setDrafts((prev) => prev.filter((item) => item.id !== id));
  };

  const activeDesigner =
    SAMPLE_DESIGNERS.find((d) => d.id === selectedDesignerId) ||
    SAMPLE_DESIGNERS[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#141413]">
      <TopNav activeScreen={activeScreen} onNavigate={handleDirectNavigate} />

      <main className="flex-1 pb-10">
        {activeScreen === 'home' && (
          <HomePage
            onNavigate={handleDirectNavigate}
            onTryOnDesign={handleTryOnDesign}
            onSelectDesigner={handleSelectDesigner}
          />
        )}

        {activeScreen === 'discover' && (
          <DiscoverPage
            onTryOnDesign={handleTryOnDesign}
            onSelectDesigner={handleSelectDesigner}
            onStartCustomRequest={(id) => handleStartCustomRequest(id)}
          />
        )}

        {activeScreen === 'try-on' && (
          <TryOnPage
            personPhoto={personPhoto}
            garmentReference={garmentReference}
            tryOnResult={tryOnResult}
            onSetPersonPhoto={handleSetPersonPhoto}
            onSetGarmentReference={handleSetGarmentReference}
            onSetTryOnResult={setTryOnResult}
            onProceedToCustomRequest={handleProceedFromTryOn}
          />
        )}

        {activeScreen === 'designer' && (
          <DesignerProfilePage
            designer={activeDesigner}
            onBackToDiscover={() => openScreen('discover')}
            onStartCustomRequest={handleStartCustomRequest}
          />
        )}

        {activeScreen === 'request' && (
          <CustomRequestPage
            initialDesignerId={requestDesignerId}
            initialPromptNote={requestPromptNote}
            stagedGarmentReference={garmentReference}
            onUpdateStagedReference={setGarmentReference}
            drafts={drafts}
            storageWarning={storageWarning}
            onSaveDraft={handleSaveDraft}
            onDeleteDraft={handleDeleteDraft}
          />
        )}
      </main>

      <Footer onNavigate={handleDirectNavigate} />
    </div>
  );
}
