import React from 'react';

interface MapSkeletonProps {
  fullScreen?: boolean;
  className?: string;
}

export const MapSkeleton: React.FC<MapSkeletonProps> = ({ fullScreen = false, className = '' }) => {
  return (
    <div 
      className={`bg-muted/50 flex items-center justify-center overflow-hidden ${
        fullScreen ? 'h-screen w-full' : 'w-full h-full'
      } ${className}`}
    >
      {/* Animated map placeholder */}
      <div className="relative w-full h-full">
        {/* Background gradient simulating map */}
        <div className="absolute inset-0 bg-gradient-to-br from-muted via-muted/80 to-muted animate-pulse" />
        
        {/* Simulated roads */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-1/4 left-0 right-0 h-0.5 bg-muted-foreground/30" />
          <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-muted-foreground/30" />
          <div className="absolute top-3/4 left-0 right-0 h-0.5 bg-muted-foreground/30" />
          <div className="absolute left-1/4 top-0 bottom-0 w-0.5 bg-muted-foreground/30" />
          <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-muted-foreground/30" />
          <div className="absolute left-3/4 top-0 bottom-0 w-0.5 bg-muted-foreground/30" />
        </div>

        {/* Center loading indicator */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="relative">
              <div className="w-12 h-12 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
            </div>
            <span className="text-sm text-muted-foreground font-medium">Loading map...</span>
          </div>
        </div>

        {/* Animated shimmer overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-background/10 to-transparent animate-shimmer" 
          style={{
            backgroundSize: '200% 100%',
            animation: 'shimmer 1.5s infinite linear',
          }}
        />
      </div>

      <style>{`
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
    </div>
  );
};
