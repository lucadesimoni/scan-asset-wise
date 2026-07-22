import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import ProtectedRoute from "@/components/ProtectedRoute";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import AssetView from "./pages/AssetView";
import ScanAsset from "./pages/ScanAsset";
import AreaAssets from "./pages/AreaAssets";
import SearchAssetsByArea from "./pages/SearchAssetsByArea";
import HierarchyManagement from "./pages/HierarchyManagement";
import AssetsManagement from "./pages/AssetsManagement";
import AssetClassesManagement from "./pages/AssetClassesManagement";
import ServicesManagement from "./pages/ServicesManagement";
import UsersManagement from "./pages/UsersManagement";
import MapView from "./pages/MapView";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/scan" element={<ProtectedRoute><ScanAsset /></ProtectedRoute>} />
            <Route path="/search-by-area" element={<ProtectedRoute><SearchAssetsByArea /></ProtectedRoute>} />
            <Route path="/area/:areaId/assets" element={<ProtectedRoute><AreaAssets /></ProtectedRoute>} />
            <Route path="/map" element={
              <ProtectedRoute>
                <ErrorBoundary>
                  <MapView />
                </ErrorBoundary>
              </ProtectedRoute>
            } />
            <Route path="/hierarchy" element={<ProtectedRoute requireRole={['admin', 'configurator']}><HierarchyManagement /></ProtectedRoute>} />
            <Route path="/assets" element={<ProtectedRoute requireRole={['admin', 'configurator']}><AssetsManagement /></ProtectedRoute>} />
            <Route path="/asset-classes" element={<ProtectedRoute requireRole="admin"><AssetClassesManagement /></ProtectedRoute>} />
            <Route path="/services" element={<ProtectedRoute requireRole="admin"><ServicesManagement /></ProtectedRoute>} />
            <Route path="/users" element={<ProtectedRoute requireRole="admin"><UsersManagement /></ProtectedRoute>} />
            <Route path="/asset/:uid" element={<AssetView />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
