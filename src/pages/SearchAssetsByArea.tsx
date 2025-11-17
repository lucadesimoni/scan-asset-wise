import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Search } from 'lucide-react';
import { AreaSearch } from '@/components/AreaSearch';

const SearchAssetsByArea = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <div className="container mx-auto px-4 py-6">
        <Button
          variant="outline"
          onClick={() => navigate('/')}
          className="mb-6"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <Card className="shadow-card">
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-3 bg-accent rounded-lg">
                <Search className="h-8 w-8 text-accent-foreground" />
              </div>
              <div>
                <CardTitle className="text-2xl">Search Assets by Area</CardTitle>
                <CardDescription className="mt-1">
                  Find all assets within a specific area by searching for the area name or code
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <AreaSearch />
          </CardContent>
        </Card>

        <Card className="mt-6 bg-muted/50">
          <CardContent className="p-6">
            <h3 className="font-semibold mb-3 text-sm">How to search:</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <span className="text-primary font-bold">•</span>
                <span>Enter an area name or code in the search field</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary font-bold">•</span>
                <span>Results show the complete hierarchy (Enterprise → Site → Building → Floor → Area)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary font-bold">•</span>
                <span>Click on any area to view all assets located in that area</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary font-bold">•</span>
                <span>Each result displays the number of assets in that area</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SearchAssetsByArea;
