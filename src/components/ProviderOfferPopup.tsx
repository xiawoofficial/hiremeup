import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

interface ProviderOfferPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (price: number, message: string) => Promise<void>;
  clientName: string;
  serviceName: string;
  clientPrice: number | null;
}

export function ProviderOfferPopup({
  isOpen,
  onClose,
  onSubmit,
  clientName,
  serviceName,
  clientPrice,
}: ProviderOfferPopupProps) {
  const [offerPrice, setOfferPrice] = useState(clientPrice?.toString() || "");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    const price = parseFloat(offerPrice);
    if (isNaN(price) || price <= 0) return;

    setIsSubmitting(true);
    try {
      await onSubmit(price, message);
      setOfferPrice("");
      setMessage("");
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Make an Offer</DialogTitle>
          <DialogDescription>
            Submit your price for {clientName}'s {serviceName} request
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Client's Price */}
          {clientPrice && (
            <div className="bg-muted/50 rounded-lg p-3">
              <p className="text-sm text-muted-foreground">Client's offered price:</p>
              <p className="text-lg font-bold text-primary">PKR {clientPrice}</p>
            </div>
          )}

          {/* Your Offer */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Your Price Offer</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-medium">PKR</span>
              <Input
                type="number"
                placeholder="Enter your price"
                value={offerPrice}
                onChange={(e) => setOfferPrice(e.target.value)}
                className="pl-9"
                min="0"
                step="0.01"
              />
            </div>
          </div>

          {/* Optional Message */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Message (optional)</label>
            <Textarea
              placeholder="Add a note about your offer..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="resize-none"
              rows={2}
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!offerPrice || parseFloat(offerPrice) <= 0 || isSubmitting}
          >
            <Send className="w-4 h-4 mr-2" />
            {isSubmitting ? "Sending..." : "Send Offer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
