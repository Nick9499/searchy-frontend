import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  FileText,
  HardDrive,
  Cpu,
  Layers,
  UploadCloud,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';

export const DocumentExplorerPreview: React.FC = () => {
  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 pt-4">
      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border border-border/70 hover:border-cyan-500/30 transition-all">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 cyan-glow-subtle">
              <HardDrive className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium">Storage Status</p>
              <h3 className="text-xl font-bold text-foreground">1.2 GB / 5 GB</h3>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium mt-0.5">
                <CheckCircle2 className="h-3 w-3" /> Adobe S3 & Redis Synced
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/70 hover:border-cyan-500/30 transition-all">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400">
              <Cpu className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium">Query Latency</p>
              <h3 className="text-xl font-bold text-foreground">18 ms</h3>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium mt-0.5">
                <TrendingUp className="h-3 w-3" /> Sub-second vector search
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/70 hover:border-cyan-500/30 transition-all">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Layers className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium">Indexed Documents</p>
              <h3 className="text-xl font-bold text-foreground">248 Files</h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Ready for search queries
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Storage and Integration Banner */}
      <Card className="border-border/70 overflow-hidden relative">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 h-40 w-40 rounded-full bg-cyan-500/10 blur-2xl pointer-events-none" />
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="h-5 w-5 text-cyan-500" /> Document & Knowledge Storage
              </CardTitle>
              <CardDescription className="text-xs">
                Upload files or connect data stores to automatically index and search.
              </CardDescription>
            </div>
            <Badge variant="cyan">Connected</Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div
            onClick={() => toast.info('Document upload API integration active.')}
            className="border-2 border-dashed border-border/80 hover:border-cyan-500/60 rounded-xl p-8 text-center cursor-pointer transition-colors bg-muted/20 hover:bg-muted/40"
          >
            <UploadCloud className="h-10 w-10 text-cyan-500 mx-auto mb-2 opacity-80" />
            <h4 className="text-sm font-semibold text-foreground">
              Drop files here or click to index
            </h4>
            <p className="text-xs text-muted-foreground mt-1">
              Supports PDF, DOCX, TXT, JSON, MD, Codebases up to 50MB
            </p>
            <Button variant="outline" size="sm" className="mt-4 text-xs font-medium">
              Browse Files
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
