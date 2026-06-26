import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Star } from "lucide-react";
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
  onSubmitted?: () => void;
}

export function ServiceFeedbackDialog({
  open,
  onOpenChange,
  serviceId,
  assetId,
  serviceName,
  onSubmitted,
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
      queryClient.invalidateQueries({ queryKey: ["asset"] });
      onSubmitted?.();
      onOpenChange(false);
      setRating(null);
      setComment("");
    },
    onError: (error: any) => {
      const msg = error?.code === "23505"
        ? "You've already submitted feedback for this service."
        : "Failed to submit feedback: " + error.message;
      toast.error(msg);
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
            <Label>Rate your satisfaction (1-5 stars) *</Label>
            <div className="flex gap-2 justify-center">
              {[1, 2, 3, 4, 5].map((star) => (
                <Button
                  key={star}
                  type="button"
                  variant="ghost"
                  size="lg"
                  onClick={() => setRating(star)}
                  className="p-2"
                >
                  <Star
                    className="h-8 w-8"
                    fill={rating && star <= rating ? "currentColor" : "none"}
                  />
                </Button>
              ))}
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
