import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Smile, Frown, Meh } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";

interface ServiceFeedbackDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  serviceId: string;
  assetId: string;
  serviceName: string;
}

export function ServiceFeedbackDialog({
  open,
  onOpenChange,
  serviceId,
  assetId,
  serviceName,
}: ServiceFeedbackDialogProps) {
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const queryClient = useQueryClient();

  const submitFeedback = useMutation({
    mutationFn: async () => {
      if (!rating) throw new Error("Please select a rating");
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase.from("service_feedback").insert({
        service_id: serviceId,
        asset_id: assetId,
        user_id: user.id,
        rating,
        comment: comment || null,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Feedback submitted successfully");
      queryClient.invalidateQueries({ queryKey: ["service-feedback"] });
      onOpenChange(false);
      setRating(null);
      setComment("");
    },
    onError: (error) => {
      toast.error("Failed to submit feedback: " + error.message);
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Feedback for {serviceName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>How satisfied are you? *</Label>
            <div className="flex gap-4 justify-center">
              <Button
                type="button"
                variant={rating === 1 ? "default" : "outline"}
                size="lg"
                onClick={() => setRating(1)}
                className="flex flex-col gap-2 h-auto py-4"
              >
                <Frown className="h-8 w-8" />
                <span className="text-xs">Poor</span>
              </Button>
              <Button
                type="button"
                variant={rating === 3 ? "default" : "outline"}
                size="lg"
                onClick={() => setRating(3)}
                className="flex flex-col gap-2 h-auto py-4"
              >
                <Meh className="h-8 w-8" />
                <span className="text-xs">Okay</span>
              </Button>
              <Button
                type="button"
                variant={rating === 5 ? "default" : "outline"}
                size="lg"
                onClick={() => setRating(5)}
                className="flex flex-col gap-2 h-auto py-4"
              >
                <Smile className="h-8 w-8" />
                <span className="text-xs">Great</span>
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="comment">Additional Comments</Label>
            <Textarea
              id="comment"
              placeholder="Tell us more about your experience..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={4}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => submitFeedback.mutate()}
            disabled={!rating || submitFeedback.isPending}
          >
            {submitFeedback.isPending ? "Submitting..." : "Submit Feedback"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
