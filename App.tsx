import React, { useState, useCallback, useEffect } from 'react';
import Header from './components/Header';
import ArticleInput from './components/ArticleInput';
import SummaryOutput from './components/SummaryOutput';
import Footer from './components/Footer';
import SavedRecords from './components/SavedRecords';
import CombinedRecordsModal from './components/CombinedRecordsModal';
import Toast from './components/Toast';
import { summarizeArticle, StructuredSummary } from './services/geminiService';

const App: React.FC = () => {
  const [articleText, setArticleText] = useState<string>('');
  const [summary, setSummary] = useState<StructuredSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [savedRecords, setSavedRecords] = useState<StructuredSummary[]>(() => {
    try {
        const item = window.localStorage.getItem('savedArticleAnalyses');
        return item ? JSON.parse(item) : [];
    } catch (error) {
        console.error("Failed to load saved records from localStorage", error);
        return [];
    }
  });
  const [isCombinedRecordsModalOpen, setIsCombinedRecordsModalOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    try {
        window.localStorage.setItem('savedArticleAnalyses', JSON.stringify(savedRecords));
    } catch (error) {
        console.error("Failed to save records to localStorage", error);
    }
  }, [savedRecords]);

  const handleSummarize = useCallback(async () => {
    if (!articleText.trim()) {
      setError('The article text is empty. Please input the text.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setSummary(null);

    try {
      const result = await summarizeArticle(articleText);
      setSummary(result);
    } catch (err: any) {
      setError(err.message || 'An error occurred whilst analysing the article. Please try again.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [articleText]);

  const handleSaveRecord = () => {
    if (summary) {
        if (savedRecords.some(record => record.judul.trim().toLowerCase() === summary.judul.trim().toLowerCase())) {
            setToast({ message: 'This analysis has already been saved.', type: 'error' });
            return;
        }
        setSavedRecords(prevRecords => [...prevRecords, summary]);
        setToast({ message: 'Analysis saved successfully.', type: 'success' });
    }
  };

  const handleDeleteRecord = useCallback((judul: string) => {
    setSavedRecords(prevRecords => prevRecords.filter(record => record.judul !== judul));
    setToast({ message: 'Record deleted successfully.', type: 'success' });
  }, []);

  return (
    <div className="bg-slate-50 min-h-screen flex flex-col font-sans text-slate-800">
      <Header />
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
      <main className="flex-grow container mx-auto px-4 py-8 md:py-12">
        <div className="max-w-4xl mx-auto">
          <ArticleInput
            value={articleText}
            onTextChange={setArticleText}
            onSubmit={handleSummarize}
            isLoading={isLoading}
          />
          <SummaryOutput
            summary={summary}
            isLoading={isLoading}
            error={error}
            onSaveRecord={handleSaveRecord}
            savedRecords={savedRecords}
            onOpenCombinedRecordsModal={() => setIsCombinedRecordsModalOpen(true)}
          />
          <SavedRecords
            records={savedRecords}
            onDeleteRecord={handleDeleteRecord}
          />
        </div>
      </main>
      <Footer />
      <CombinedRecordsModal
        isOpen={isCombinedRecordsModalOpen}
        onClose={() => setIsCombinedRecordsModalOpen(false)}
        records={savedRecords}
      />
    </div>
  );
};

export default App;