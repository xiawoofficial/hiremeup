import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { 
  Camera,
  CreditCard,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  User,
  Phone,
  MapPin,
  Calendar,
  FileText,
  Clock,
  XCircle,
  RefreshCw
} from "lucide-react";
import { cn } from "@/lib/utils";

type OnboardingStep = "contact" | "kyc" | "pending";

export default function ProviderOnboardingPage() {
  const { user, profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [step, setStep] = useState<OnboardingStep>("contact");
  const [isLoading, setIsLoading] = useState(false);
  const [kycStatus, setKycStatus] = useState<"pending" | "approved" | "rejected" | null>(null);
  
  // Contact info state
  const [phone, setPhone] = useState("");
  const [cnicNumber, setCnicNumber] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  
  // KYC state
  const [profilePic, setProfilePic] = useState<File | null>(null);
  const [idFront, setIdFront] = useState<File | null>(null);
  const [idBack, setIdBack] = useState<File | null>(null);
  const [profilePicPreview, setProfilePicPreview] = useState<string | null>(null);
  const [idFrontPreview, setIdFrontPreview] = useState<string | null>(null);
  const [idBackPreview, setIdBackPreview] = useState<string | null>(null);
  
  const profilePicRef = useRef<HTMLInputElement>(null);
  const idFrontRef = useRef<HTMLInputElement>(null);
  const idBackRef = useRef<HTMLInputElement>(null);

  // Check existing KYC status on mount
  useEffect(() => {
    const checkKycStatus = async () => {
      if (!user) return;
      
      // Check if KYC request already exists
      const { data: kycRequest } = await supabase
        .from('kyc_requests')
        .select('status')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (kycRequest) {
        setKycStatus(kycRequest.status as "pending" | "approved" | "rejected");
        if (kycRequest.status === "pending") {
          setStep("pending");
        } else if (kycRequest.status === "approved") {
          navigate("/");
        }
      }
      
      // Load existing profile data
      const { data: providerData } = await supabase
        .from('service_providers')
        .select('cnic_number, date_of_birth, city, address')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (providerData) {
        if (providerData.cnic_number) setCnicNumber(providerData.cnic_number);
        if (providerData.date_of_birth) setDateOfBirth(providerData.date_of_birth);
        if (providerData.city) setCity(providerData.city);
        if (providerData.address) setAddress(providerData.address);
      }
      
      if (profile?.phone) setPhone(profile.phone);
    };
    
    checkKycStatus();
  }, [user, profile, navigate]);

  const handleFileChange = (
    file: File | null, 
    setFile: (f: File | null) => void, 
    setPreview: (s: string | null) => void
  ) => {
    if (file) {
      setFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadFile = async (file: File, bucket: string, userId: string, fileName: string) => {
    const fileExt = file.name.split('.').pop();
    const filePath = `${userId}/${fileName}.${fileExt}`;
    
    const { error } = await supabase.storage
      .from(bucket)
      .upload(filePath, file, { upsert: true });
    
    if (error) throw error;
    
    const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
    return data.publicUrl;
  };

  const handleContactSubmit = async () => {
    if (!user) return;
    
    if (!phone.trim() || !cnicNumber.trim() || !dateOfBirth || !city.trim() || !address.trim()) {
      toast({
        title: "All fields required",
        description: "Please fill in all contact information",
        variant: "destructive",
      });
      return;
    }
    
    setIsLoading(true);
    
    try {
      // Update profile with phone
      await supabase
        .from('profiles')
        .update({ phone })
        .eq('user_id', user.id);
      
      // Update service_providers with additional info
      await supabase
        .from('service_providers')
        .update({
          cnic_number: cnicNumber,
          date_of_birth: dateOfBirth,
          city,
          address
        })
        .eq('user_id', user.id);
      
      toast({
        title: "Contact info saved",
        description: "Please proceed with KYC verification",
      });
      
      setStep("kyc");
    } catch (error) {
      console.error("Error saving contact info:", error);
      toast({
        title: "Error",
        description: "Failed to save contact information",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleKycSubmit = async () => {
    if (!user) return;
    
    if (!profilePic || !idFront || !idBack) {
      toast({
        title: "Documents Required",
        description: "Please upload all required documents",
        variant: "destructive",
      });
      return;
    }
    
    setIsLoading(true);
    
    try {
      // Upload files
      const profilePicUrl = await uploadFile(profilePic, 'profile-pictures', user.id, 'profile');
      const idFrontUrl = await uploadFile(idFront, 'kyc-documents', user.id, 'id-front');
      const idBackUrl = await uploadFile(idBack, 'kyc-documents', user.id, 'id-back');
      
      // Check if KYC request already exists (for re-submission)
      const { data: existingKyc } = await supabase
        .from('kyc_requests')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (existingKyc) {
        // Update existing KYC request
        await supabase
          .from('kyc_requests')
          .update({
            profile_picture_url: profilePicUrl,
            id_front_url: idFrontUrl,
            id_back_url: idBackUrl,
            status: 'pending',
            reviewed_at: null,
            reviewed_by: null,
            admin_notes: null
          })
          .eq('user_id', user.id);
      } else {
        // Create new KYC request
        await supabase
          .from('kyc_requests')
          .insert({
            user_id: user.id,
            profile_picture_url: profilePicUrl,
            id_front_url: idFrontUrl,
            id_back_url: idBackUrl,
            status: 'pending'
          });
      }
      
      // Update profile avatar
      await supabase
        .from('profiles')
        .update({ avatar_url: profilePicUrl })
        .eq('user_id', user.id);
      
      // Update service_provider kyc_status
      await supabase
        .from('service_providers')
        .update({ kyc_status: 'pending' })
        .eq('user_id', user.id);
      
      setKycStatus("pending");
      setStep("pending");
      
      toast({
        title: "KYC Submitted!",
        description: "Your verification request is under review.",
      });
    } catch (error) {
      console.error("KYC submission error:", error);
      toast({
        title: "Submission Failed",
        description: "Failed to submit KYC documents. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleReapply = () => {
    setKycStatus(null);
    setStep("contact");
    // Clear file states
    setProfilePic(null);
    setIdFront(null);
    setIdBack(null);
    setProfilePicPreview(null);
    setIdFrontPreview(null);
    setIdBackPreview(null);
  };

  const renderContactStep = () => (
    <div className="space-y-6 animate-slide-up">
      <div className="text-center mb-6">
        <h3 className="text-xl font-semibold text-foreground">Contact Information</h3>
        <p className="text-sm text-muted-foreground mt-1">Please provide your personal details</p>
      </div>
      
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="phone">Phone Number *</Label>
          <div className="relative">
            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              id="phone"
              type="tel"
              placeholder="+92 300 1234567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="cnic">CNIC Number *</Label>
          <div className="relative">
            <FileText className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              id="cnic"
              type="text"
              placeholder="12345-1234567-1"
              value={cnicNumber}
              onChange={(e) => setCnicNumber(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="dob">Date of Birth *</Label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              id="dob"
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="city">City *</Label>
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              id="city"
              type="text"
              placeholder="Karachi"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="address">Full Address *</Label>
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              id="address"
              type="text"
              placeholder="House #, Street, Area"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
      </div>
      
      <Button 
        onClick={handleContactSubmit}
        className="w-full"
        disabled={isLoading}
      >
        {isLoading ? "Saving..." : "Continue to KYC"}
        <ArrowRight className="w-4 h-4 ml-2" />
      </Button>
    </div>
  );

  const renderKycStep = () => (
    <div className="space-y-6 animate-slide-up">
      <div className="text-center mb-4">
        <h3 className="text-xl font-semibold text-foreground">KYC Verification</h3>
        <p className="text-sm text-muted-foreground mt-1">Upload your documents to verify your identity</p>
      </div>
      
      {/* Profile Picture */}
      <div className="space-y-2">
        <Label>Profile Picture *</Label>
        <div 
          onClick={() => profilePicRef.current?.click()}
          className={cn(
            "relative w-24 h-24 mx-auto rounded-full border-2 border-dashed cursor-pointer transition-all flex items-center justify-center overflow-hidden",
            profilePicPreview ? "border-primary" : "border-border hover:border-primary/50"
          )}
        >
          {profilePicPreview ? (
            <img src={profilePicPreview} alt="Profile" className="w-full h-full object-cover" />
          ) : (
            <Camera className="w-8 h-8 text-muted-foreground" />
          )}
          {profilePicPreview && (
            <div className="absolute bottom-0 right-0 bg-primary rounded-full p-1">
              <CheckCircle2 className="w-4 h-4 text-primary-foreground" />
            </div>
          )}
        </div>
        <input
          ref={profilePicRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFileChange(e.target.files?.[0] || null, setProfilePic, setProfilePicPreview)}
        />
        <p className="text-xs text-center text-muted-foreground">Tap to upload</p>
      </div>
      
      {/* ID Card Front */}
      <div className="space-y-2">
        <Label>ID Card - Front *</Label>
        <div 
          onClick={() => idFrontRef.current?.click()}
          className={cn(
            "relative h-32 rounded-xl border-2 border-dashed cursor-pointer transition-all flex flex-col items-center justify-center overflow-hidden",
            idFrontPreview ? "border-primary" : "border-border hover:border-primary/50"
          )}
        >
          {idFrontPreview ? (
            <>
              <img src={idFrontPreview} alt="ID Front" className="w-full h-full object-cover" />
              <div className="absolute top-2 right-2 bg-primary rounded-full p-1">
                <CheckCircle2 className="w-4 h-4 text-primary-foreground" />
              </div>
            </>
          ) : (
            <>
              <CreditCard className="w-8 h-8 text-muted-foreground mb-2" />
              <span className="text-sm text-muted-foreground">Upload front side</span>
            </>
          )}
        </div>
        <input
          ref={idFrontRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFileChange(e.target.files?.[0] || null, setIdFront, setIdFrontPreview)}
        />
      </div>
      
      {/* ID Card Back */}
      <div className="space-y-2">
        <Label>ID Card - Back *</Label>
        <div 
          onClick={() => idBackRef.current?.click()}
          className={cn(
            "relative h-32 rounded-xl border-2 border-dashed cursor-pointer transition-all flex flex-col items-center justify-center overflow-hidden",
            idBackPreview ? "border-primary" : "border-border hover:border-primary/50"
          )}
        >
          {idBackPreview ? (
            <>
              <img src={idBackPreview} alt="ID Back" className="w-full h-full object-cover" />
              <div className="absolute top-2 right-2 bg-primary rounded-full p-1">
                <CheckCircle2 className="w-4 h-4 text-primary-foreground" />
              </div>
            </>
          ) : (
            <>
              <CreditCard className="w-8 h-8 text-muted-foreground mb-2" />
              <span className="text-sm text-muted-foreground">Upload back side</span>
            </>
          )}
        </div>
        <input
          ref={idBackRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFileChange(e.target.files?.[0] || null, setIdBack, setIdBackPreview)}
        />
      </div>
      
      <div className="flex gap-3">
        <Button 
          type="button"
          variant="outline"
          className="flex-1"
          onClick={() => setStep("contact")}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <Button 
          onClick={handleKycSubmit}
          className="flex-1"
          disabled={isLoading || !profilePic || !idFront || !idBack}
        >
          {isLoading ? "Submitting..." : "Submit KYC"}
        </Button>
      </div>
    </div>
  );

  const renderPendingStep = () => (
    <div className="space-y-6 animate-slide-up text-center py-8">
      {kycStatus === "pending" ? (
        <>
          <div className="w-20 h-20 mx-auto bg-amber-500/10 rounded-full flex items-center justify-center">
            <Clock className="w-10 h-10 text-amber-500" />
          </div>
          <div>
            <h3 className="text-xl font-semibold text-foreground">Verification Pending</h3>
            <p className="text-muted-foreground mt-2">
              Your KYC request is under review. We will verify your documents within 24 working hours.
            </p>
          </div>
          <div className="bg-muted/50 rounded-xl p-4">
            <p className="text-sm text-muted-foreground">
              You will be notified once your account is verified. Thank you for your patience.
            </p>
          </div>
        </>
      ) : kycStatus === "rejected" ? (
        <>
          <div className="w-20 h-20 mx-auto bg-destructive/10 rounded-full flex items-center justify-center">
            <XCircle className="w-10 h-10 text-destructive" />
          </div>
          <div>
            <h3 className="text-xl font-semibold text-foreground">Verification Rejected</h3>
            <p className="text-muted-foreground mt-2">
              Unfortunately, your KYC request was not approved. Please review your documents and try again.
            </p>
          </div>
          <Button onClick={handleReapply} className="w-full">
            <RefreshCw className="w-4 h-4 mr-2" />
            Re-apply for Verification
          </Button>
        </>
      ) : null}
    </div>
  );

  // Progress indicator
  const steps = ["contact", "kyc", "pending"];
  const currentStepIndex = steps.indexOf(step);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="app-header">
        <h1 className="font-bold text-xl">HireUP</h1>
      </header>

      <main className="flex-1 px-4 py-6">
        {/* Progress Steps */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {steps.map((s, i) => (
            <div key={s} className="flex items-center">
              <div 
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors",
                  i <= currentStepIndex 
                    ? "bg-primary text-primary-foreground" 
                    : "bg-muted text-muted-foreground"
                )}
              >
                {i + 1}
              </div>
              {i < steps.length - 1 && (
                <div 
                  className={cn(
                    "w-12 h-1 mx-1 rounded transition-colors",
                    i < currentStepIndex ? "bg-primary" : "bg-muted"
                  )}
                />
              )}
            </div>
          ))}
        </div>

        {/* Step Content */}
        <div className="max-w-md mx-auto">
          {step === "contact" && renderContactStep()}
          {step === "kyc" && renderKycStep()}
          {step === "pending" && renderPendingStep()}
        </div>
      </main>
    </div>
  );
}
