import { useEffect, useState } from "react";
import { Plus, Edit, Trash2, MoreHorizontal } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Wrench,
  Zap,
  Hammer,
  Paintbrush,
  Wind,
  Home,
  Droplets,
  Snowflake,
  WashingMachine,
  SprayCan,
  Sofa,
  Droplet,
  Bug,
  Sun,
  Camera,
  Truck,
  Package,
  Car,
  Flower2,
  GraduationCap,
  Sparkles,
} from "lucide-react";

interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  isActive: boolean;
  providerCount: number;
  dbServiceType: string;
  group: string;
}

// All service categories matching ServicesPage
const allServiceCategories = [
  // Phase 1: Home Repair & Maintenance
  { slug: "plumber", name: "Plumber", description: "Plumbing services", icon: "droplets", dbServiceType: "plumber", group: "Home Repair & Maintenance" },
  { slug: "electrician", name: "Electrician", description: "Electrical services", icon: "zap", dbServiceType: "electrician", group: "Home Repair & Maintenance" },
  { slug: "hvac", name: "AC Repair & Service", description: "Heating and cooling", icon: "snowflake", dbServiceType: "hvac", group: "Home Repair & Maintenance" },
  { slug: "appliance_repair", name: "Appliance Repair", description: "Washing machine, refrigerator, microwave", icon: "washing_machine", dbServiceType: "electrician", group: "Home Repair & Maintenance" },
  { slug: "handyman", name: "Handyman", description: "General repairs", icon: "wrench", dbServiceType: "handyman", group: "Home Repair & Maintenance" },
  
  // Phase 2: Cleaning Services
  { slug: "home_cleaning", name: "Home Cleaning", description: "Deep cleaning, kitchen, bathroom", icon: "home", dbServiceType: "handyman", group: "Cleaning Services" },
  { slug: "sofa_carpet", name: "Sofa & Carpet Cleaning", description: "Sofa and carpet shampooing", icon: "sofa", dbServiceType: "handyman", group: "Cleaning Services" },
  { slug: "water_tank", name: "Water Tank Cleaning", description: "Tank cleaning and sanitization", icon: "droplet", dbServiceType: "plumber", group: "Cleaning Services" },
  { slug: "ro_service", name: "RO / Water Purifier", description: "RO servicing, filter replacement", icon: "spray_can", dbServiceType: "plumber", group: "Cleaning Services" },
  { slug: "geyser_repair", name: "Geyser Repair", description: "Geyser servicing and installation", icon: "wind", dbServiceType: "electrician", group: "Cleaning Services" },
  
  // Phase 3: Specialized & Premium
  { slug: "pest_control", name: "Pest Control", description: "Cockroach, termite, bed bug control", icon: "bug", dbServiceType: "handyman", group: "Specialized & Premium" },
  { slug: "painter", name: "Painting & Polishing", description: "Wall painting, wood polishing", icon: "paintbrush", dbServiceType: "painter", group: "Specialized & Premium" },
  { slug: "carpenter", name: "Interior Work", description: "Modular kitchen, wardrobe, ceiling", icon: "hammer", dbServiceType: "carpenter", group: "Specialized & Premium" },
  { slug: "solar_installation", name: "Solar Panel Installation", description: "Panel installation and maintenance", icon: "sun", dbServiceType: "electrician", group: "Specialized & Premium" },
  { slug: "cctv_installation", name: "CCTV Installation", description: "CCTV setup and repair", icon: "camera", dbServiceType: "electrician", group: "Specialized & Premium" },
  
  // Phase 4: On-Demand & Logistics
  { slug: "packers_movers", name: "Packers & Movers", description: "Local and intercity shifting", icon: "truck", dbServiceType: "handyman", group: "On-Demand & Logistics" },
  { slug: "furniture_assembly", name: "Furniture Assembly", description: "Assembly and disassembly", icon: "package", dbServiceType: "carpenter", group: "On-Demand & Logistics" },
  { slug: "vehicle_assistance", name: "Vehicle Breakdown", description: "Towing, battery, flat tire", icon: "car", dbServiceType: "handyman", group: "On-Demand & Logistics" },
  
  // Phase 5: Lifestyle Services
  { slug: "gardener", name: "Gardener", description: "Garden maintenance, lawn mowing", icon: "flower", dbServiceType: "handyman", group: "Lifestyle Services" },
  { slug: "car_wash", name: "Car Wash (Doorstep)", description: "Exterior, interior, detailing", icon: "car", dbServiceType: "handyman", group: "Lifestyle Services" },
  { slug: "home_tutor", name: "Home Tutor", description: "Primary, secondary, higher secondary", icon: "graduation_cap", dbServiceType: "handyman", group: "Lifestyle Services" },
  { slug: "beauty_services", name: "Beauty Services", description: "Haircut, facial, makeup", icon: "sparkles", dbServiceType: "handyman", group: "Lifestyle Services" },
];

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  wrench: Wrench,
  zap: Zap,
  hammer: Hammer,
  paintbrush: Paintbrush,
  wind: Wind,
  home: Home,
  droplets: Droplets,
  snowflake: Snowflake,
  washing_machine: WashingMachine,
  spray_can: SprayCan,
  sofa: Sofa,
  droplet: Droplet,
  bug: Bug,
  sun: Sun,
  camera: Camera,
  truck: Truck,
  package: Package,
  car: Car,
  flower: Flower2,
  graduation_cap: GraduationCap,
  sparkles: Sparkles,
};

export default function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    isActive: true,
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    setLoading(true);
    
    // Fetch provider counts by service type
    const { data: providerCounts, error } = await supabase
      .from("service_providers")
      .select("service_type");

    if (error) {
      console.error("Error fetching provider counts:", error);
      setLoading(false);
      return;
    }

    // Count providers per service type
    const countMap: Record<string, number> = {};
    providerCounts?.forEach((p) => {
      countMap[p.service_type] = (countMap[p.service_type] || 0) + 1;
    });

    // Build categories with real counts - only show count for base service types
    // Sub-categories (derived) should show N/A since providers don't specifically register for them
    const baseServiceTypes = ["plumber", "electrician", "carpenter", "painter", "hvac", "handyman"];
    
    const categoriesWithCounts: Category[] = allServiceCategories.map((st) => {
      const isBaseCategory = baseServiceTypes.includes(st.slug) || st.slug === st.dbServiceType;
      return {
        id: st.slug,
        name: st.name,
        slug: st.slug,
        description: st.description,
        icon: st.icon,
        isActive: true,
        providerCount: isBaseCategory ? (countMap[st.dbServiceType] || 0) : -1, // -1 means N/A
        dbServiceType: st.dbServiceType,
        group: st.group,
      };
    });

    setCategories(categoriesWithCounts);
    setLoading(false);
  };

  const handleOpenDialog = (category?: Category) => {
    if (category) {
      setEditingCategory(category);
      setFormData({
        name: category.name,
        description: category.description,
        isActive: category.isActive,
      });
    } else {
      setEditingCategory(null);
      setFormData({ name: "", description: "", isActive: true });
    }
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (editingCategory) {
      setCategories(
        categories.map((cat) =>
          cat.id === editingCategory.id
            ? { ...cat, ...formData, slug: formData.name.toLowerCase().replace(/\s+/g, "_") }
            : cat
        )
      );
      toast({ title: "Category updated", description: "The category has been updated." });
    } else {
      const newCategory: Category = {
        id: Date.now().toString(),
        name: formData.name,
        slug: formData.name.toLowerCase().replace(/\s+/g, "_"),
        description: formData.description,
        icon: "home",
        isActive: formData.isActive,
        providerCount: 0,
        dbServiceType: "handyman",
        group: "Custom",
      };
      setCategories([...categories, newCategory]);
      toast({ title: "Category created", description: "New category has been added." });
    }
    setIsDialogOpen(false);
  };

  const handleDelete = (id: string) => {
    setCategories(categories.filter((cat) => cat.id !== id));
    toast({ title: "Category deleted", description: "The category has been removed." });
  };

  const toggleActive = (id: string) => {
    setCategories(
      categories.map((cat) =>
        cat.id === id ? { ...cat, isActive: !cat.isActive } : cat
      )
    );
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Service Categories</h1>
              <p className="text-muted-foreground">Manage service types and categories</p>
            </div>
          </div>
          <div className="grid gap-4">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Service Categories</h1>
            <p className="text-muted-foreground">Manage service types and categories</p>
          </div>
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="h-4 w-4 mr-2" /> Add Category
          </Button>
        </div>

        {/* Group categories by their group */}
        {["Home Repair & Maintenance", "Cleaning Services", "Specialized & Premium", "On-Demand & Logistics", "Lifestyle Services", "Custom"].map((groupName) => {
          const groupCategories = categories.filter((cat) => cat.group === groupName);
          if (groupCategories.length === 0) return null;
          
          return (
            <div key={groupName} className="space-y-3">
              <h2 className="text-lg font-semibold text-foreground border-b pb-2">{groupName}</h2>
              <div className="grid gap-3">
                {groupCategories.map((category) => {
                  const IconComponent = iconMap[category.icon] || Home;
                  return (
                    <div
                      key={category.id}
                      className="bg-card border border-border rounded-lg p-4 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                          <IconComponent className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold">{category.name}</h3>
                            <Badge variant={category.isActive ? "default" : "secondary"}>
                              {category.isActive ? "Active" : "Inactive"}
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {category.dbServiceType}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{category.description}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {category.providerCount === -1 
                              ? <span className="italic">No dedicated providers (derived from {category.dbServiceType})</span>
                              : `${category.providerCount} providers available`
                            }
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={category.isActive}
                          onCheckedChange={() => toggleActive(category.id)}
                        />
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleOpenDialog(category)}>
                              <Edit className="h-4 w-4 mr-2" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => handleDelete(category.id)}
                            >
                              <Trash2 className="h-4 w-4 mr-2" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Add/Edit Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingCategory ? "Edit Category" : "Add New Category"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Category Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Plumber"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief description of this service category"
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="active">Active Status</Label>
                <Switch
                  id="active"
                  checked={formData.isActive}
                  onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSave}>
                {editingCategory ? "Save Changes" : "Add Category"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
