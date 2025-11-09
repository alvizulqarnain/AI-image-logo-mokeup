
import React, { useState, useCallback } from 'react';
import { generateMockup, editImage } from './services/geminiService';
import { fileToBase64 } from './utils/fileUtils';
import { UploadIcon, PhotoIcon, SparklesIcon } from './components/icons';

// --- Helper Components (defined outside App to prevent re-renders) ---

interface ImageDisplayProps {
  title: string;
  imageUrl: string | null;
  isLoading: boolean;
  placeholderText: string;
}

const ImageDisplay: React.FC<ImageDisplayProps> = ({ title, imageUrl, isLoading, placeholderText }) => (
  <div className="bg-gray-800/50 p-4 rounded-xl shadow-lg flex flex-col h-full">
    <h2 className="text-lg font-semibold text-cyan-300 mb-3">{title}</h2>
    <div className="flex-grow bg-gray-900/70 rounded-lg flex items-center justify-center aspect-square w-full">
      {isLoading ? (
        <div className="flex flex-col items-center gap-2 text-gray-400">
          <svg className="animate-spin h-8 w-8 text-cyan-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          Generating...
        </div>
      ) : imageUrl ? (
        <img src={imageUrl} alt={title} className="rounded-lg object-contain max-h-full max-w-full" />
      ) : (
        <div className="text-center text-gray-500 flex flex-col items-center">
            <PhotoIcon className="w-12 h-12 mb-2"/>
            <p>{placeholderText}</p>
        </div>
      )}
    </div>
  </div>
);

// --- Main App Component ---

const App: React.FC = () => {
  const [mockupPrompt, setMockupPrompt] = useState<string>("A professional photo of a plain white coffee mug on a clean, minimalist wooden desk next to a laptop.");
  const [editPrompt, setEditPrompt] = useState<string>("Place the uploaded logo onto the center of the mug, making it look like it was professionally printed on it.");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(null);

  const [mockupImageUrl, setMockupImageUrl] = useState<string | null>(null);
  const [finalImageUrl, setFinalImageUrl] = useState<string | null>(null);

  const [isLoadingMockup, setIsLoadingMockup] = useState<boolean>(false);
  const [isLoadingFinal, setIsLoadingFinal] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  
  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (logoPreviewUrl) {
          URL.revokeObjectURL(logoPreviewUrl);
      }
      setLogoFile(file);
      const previewUrl = URL.createObjectURL(file);
      setLogoPreviewUrl(previewUrl);
    }
  };

  const handleGenerateMockup = useCallback(async () => {
    if (!mockupPrompt.trim()) {
      setError("Please enter a prompt to generate the mockup.");
      return;
    }
    setIsLoadingMockup(true);
    setError(null);
    setMockupImageUrl(null);
    setFinalImageUrl(null); // Reset final image when generating a new mockup

    try {
      const imageB64 = await generateMockup(mockupPrompt);
      setMockupImageUrl(`data:image/jpeg;base64,${imageB64}`);
    } catch (err) {
      console.error(err);
      setError("Failed to generate mockup. Please check the console for details.");
    } finally {
      setIsLoadingMockup(false);
    }
  }, [mockupPrompt]);

  const handleApplyLogo = useCallback(async () => {
    if (!mockupImageUrl || !logoFile) {
      setError("Please generate a mockup and upload a logo first.");
      return;
    }
    if(!editPrompt.trim()){
      setError("Please enter an editing prompt.");
      return;
    }

    setIsLoadingFinal(true);
    setError(null);
    setFinalImageUrl(null);

    try {
      const [mockupB64, logoB64] = await Promise.all([
        fetch(mockupImageUrl).then(res => res.blob()).then(blob => fileToBase64(new File([blob], 'mockup.jpg'))),
        fileToBase64(logoFile)
      ]);

      const mockupData = { data: mockupB64, mimeType: 'image/jpeg' };
      const logoData = { data: logoB64, mimeType: logoFile.type };

      const finalImageB64 = await editImage(mockupData, logoData, editPrompt);
      setFinalImageUrl(`data:image/png;base64,${finalImageB64}`);

    } catch (err) {
      console.error(err);
      setError("Failed to apply logo. Please check the console for details.");
    } finally {
      setIsLoadingFinal(false);
    }
  }, [mockupImageUrl, logoFile, editPrompt]);

  const isEditingDisabled = !mockupImageUrl || isLoadingMockup;

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-violet-500">
            AI Product Mockup Generator
          </h1>
          <p className="mt-2 text-lg text-gray-400">
            Generate mockups and apply your logo instantly with Gemini AI.
          </p>
        </header>

        {error && (
            <div className="bg-red-500/20 border border-red-500 text-red-300 px-4 py-3 rounded-lg relative mb-6" role="alert">
                <strong className="font-bold">Error: </strong>
                <span className="block sm:inline">{error}</span>
                <span className="absolute top-0 bottom-0 right-0 px-4 py-3" onClick={() => setError(null)}>
                    <svg className="fill-current h-6 w-6 text-red-400" role="button" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><title>Close</title><path d="M14.348 14.849a1.2 1.2 0 0 1-1.697 0L10 11.819l-2.651 3.029a1.2 1.2 0 1 1-1.697-1.697l2.758-3.15-2.759-3.152a1.2 1.2 0 1 1 1.697-1.697L10 8.183l2.651-3.031a1.2 1.2 0 1 1 1.697 1.697l-2.758 3.152 2.758 3.15a1.2 1.2 0 0 1 0 1.698z"/></svg>
                </span>
            </div>
        )}

        <main className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Controls Column */}
          <div className="lg:col-span-1 flex flex-col gap-6">
              {/* Step 1 */}
              <div className="bg-gray-800/50 p-6 rounded-xl shadow-lg h-fit">
                  <h2 className="text-xl font-semibold mb-4 text-cyan-300">Step 1: Generate Mockup</h2>
                  <label htmlFor="mockup-prompt" className="block text-sm font-medium text-gray-300 mb-2">Describe the mockup you want:</label>
                  <textarea
                      id="mockup-prompt"
                      rows={4}
                      value={mockupPrompt}
                      onChange={(e) => setMockupPrompt(e.target.value)}
                      className="w-full bg-gray-900/70 border border-gray-600 rounded-md p-2 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition"
                      placeholder="e.g., A black cotton t-shirt on a hanger."
                  />
                  <button onClick={handleGenerateMockup} disabled={isLoadingMockup} className="mt-4 w-full bg-cyan-600 hover:bg-cyan-500 disabled:bg-cyan-800 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2">
                      <SparklesIcon className="w-5 h-5"/>
                      {isLoadingMockup ? 'Generating...' : 'Generate Image'}
                  </button>
              </div>

              {/* Step 2 */}
              <div className={`bg-gray-800/50 p-6 rounded-xl shadow-lg h-fit transition-opacity ${isEditingDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
                  <h2 className="text-xl font-semibold mb-4 text-cyan-300">Step 2: Apply Your Logo</h2>
                  <div className="space-y-4">
                      <div>
                          <label className="block text-sm font-medium text-gray-300 mb-2">Upload your logo (PNG preferred):</label>
                          <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-600 border-dashed rounded-md">
                              <div className="space-y-1 text-center">
                                  {logoPreviewUrl ? (
                                      <img src={logoPreviewUrl} alt="Logo Preview" className="mx-auto h-24 w-auto object-contain"/>
                                  ) : (
                                    <>
                                      <UploadIcon className="mx-auto h-12 w-12 text-gray-500" />
                                      <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
                                    </>
                                  )}
                                  <div className="flex text-sm text-gray-500 justify-center">
                                      <label htmlFor="logo-upload" className="relative cursor-pointer bg-gray-800 rounded-md font-medium text-cyan-400 hover:text-cyan-300 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-offset-gray-900 focus-within:ring-cyan-500 px-2">
                                          <span>{logoFile ? "Change file" : "Upload a file"}</span>
                                          <input id="logo-upload" name="logo-upload" type="file" className="sr-only" onChange={handleLogoChange} accept="image/*" disabled={isEditingDisabled}/>
                                      </label>
                                  </div>
                              </div>
                          </div>
                      </div>
                      <div>
                        <label htmlFor="edit-prompt" className="block text-sm font-medium text-gray-300 mb-2">Describe how to apply the logo:</label>
                        <textarea
                            id="edit-prompt"
                            rows={4}
                            value={editPrompt}
                            onChange={(e) => setEditPrompt(e.target.value)}
                            className="w-full bg-gray-900/70 border border-gray-600 rounded-md p-2 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition"
                            placeholder="e.g., Place the logo on the left chest area."
                            disabled={isEditingDisabled}
                        />
                      </div>
                      <button onClick={handleApplyLogo} disabled={isEditingDisabled || isLoadingFinal || !logoFile} className="w-full bg-violet-600 hover:bg-violet-500 disabled:bg-violet-800 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2">
                          <SparklesIcon className="w-5 h-5"/>
                          {isLoadingFinal ? 'Applying...' : 'Apply Logo'}
                      </button>
                  </div>
              </div>
          </div>

          {/* Image Columns */}
          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
            <ImageDisplay 
                title="Generated Mockup"
                imageUrl={mockupImageUrl}
                isLoading={isLoadingMockup}
                placeholderText="Your generated mockup will appear here."
            />
            <ImageDisplay
                title="Final Result"
                imageUrl={finalImageUrl}
                isLoading={isLoadingFinal}
                placeholderText="Your final image with the logo will appear here."
            />
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
