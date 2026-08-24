import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { DbMaterial, Material, CreateMaterialInput, UpdateMaterialInput } from '../types';

export const materialService = {
  /**
   * Fetch all materials belonging to a given workspace from public.materials.
   */
  async getMaterials(workspaceId: string): Promise<Material[]> {
    if (!isSupabaseConfigured || !workspaceId) {
      return [];
    }

    try {
      const { data, error } = await supabase
        .from('materials')
        .select('*')
        .eq('workspace_id', workspaceId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching materials from Supabase:', error);
        throw error;
      }

      if (!data) return [];
      return data.map((dbRecord: DbMaterial) => this.mapDbMaterialToUi(dbRecord));
    } catch (err) {
      console.warn('materialService.getMaterials failed:', err);
      return [];
    }
  },

  /**
   * Fetch a single material by its ID.
   */
  async getMaterial(materialId: string): Promise<Material | null> {
    if (!isSupabaseConfigured || !materialId) {
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('materials')
        .select('*')
        .eq('id', materialId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching material by ID:', error);
        return null;
      }

      return data ? this.mapDbMaterialToUi(data as DbMaterial) : null;
    } catch (err) {
      console.warn('materialService.getMaterial failed:', err);
      return null;
    }
  },

  /**
   * Register a new material spool in public.materials.
   */
  async createMaterial(workspaceId: string, input: CreateMaterialInput): Promise<Material | null> {
    if (!isSupabaseConfigured || !workspaceId) {
      throw new Error('Supabase is not configured or workspace ID is missing');
    }

    const trimmedName = input.name.trim();
    if (!trimmedName) {
      throw new Error('Material name is required');
    }

    try {
      const totalWeight = input.totalWeightGrams ?? 1000;
      const remainingWeight = input.remainingWeightGrams ?? totalWeight;
      const costPerKg = input.costPerKg ?? 25.00;

      const payload = {
        workspace_id: workspaceId,
        name: trimmedName,
        manufacturer: input.manufacturer?.trim() || 'Standard Spool',
        material_type: input.type?.trim() || 'PLA',
        colour: input.color?.trim() || 'Black',
        total_weight_grams: totalWeight,
        remaining_weight_grams: remainingWeight,
        cost_per_kg: costPerKg
      };

      const { data, error } = await supabase
        .from('materials')
        .insert([payload])
        .select()
        .single();

      if (error) {
        console.error('Error inserting material into Supabase:', error);
        throw error;
      }

      return data ? this.mapDbMaterialToUi(data as DbMaterial) : null;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to register material';
      console.error('materialService.createMaterial failed:', err);
      throw new Error(message);
    }
  },

  /**
   * Update an existing material in public.materials.
   */
  async updateMaterial(materialId: string, input: UpdateMaterialInput): Promise<Material | null> {
    if (!isSupabaseConfigured || !materialId) {
      return null;
    }

    try {
      const updates: Partial<DbMaterial> = {};
      if (input.name !== undefined) updates.name = input.name.trim();
      if (input.manufacturer !== undefined) updates.manufacturer = input.manufacturer.trim();
      if (input.type !== undefined) updates.material_type = input.type.trim();
      if (input.color !== undefined) updates.colour = input.color.trim();
      if (input.totalWeightGrams !== undefined) updates.total_weight_grams = input.totalWeightGrams;
      if (input.remainingWeightGrams !== undefined) updates.remaining_weight_grams = input.remainingWeightGrams;
      if (input.costPerKg !== undefined) updates.cost_per_kg = input.costPerKg;

      const { data, error } = await supabase
        .from('materials')
        .update(updates)
        .eq('id', materialId)
        .select()
        .single();

      if (error) {
        console.error('Error updating material in Supabase:', error);
        return null;
      }

      return data ? this.mapDbMaterialToUi(data as DbMaterial) : null;
    } catch (err) {
      console.error('materialService.updateMaterial failed:', err);
      return null;
    }
  },

  /**
   * Delete a material from public.materials.
   */
  async deleteMaterial(materialId: string): Promise<boolean> {
    if (!isSupabaseConfigured || !materialId) {
      return false;
    }

    try {
      const { error } = await supabase
        .from('materials')
        .delete()
        .eq('id', materialId);

      if (error) {
        console.error('Error deleting material from Supabase:', error);
        return false;
      }

      return true;
    } catch (err) {
      console.error('materialService.deleteMaterial failed:', err);
      return false;
    }
  },

  /**
   * Realtime subscription for materials in a given workspace.
   */
  subscribeToWorkspaceMaterials(
    workspaceId: string,
    onInsertOrUpdate: (material: Material) => void,
    onDelete?: (materialId: string) => void
  ): () => void {
    if (!isSupabaseConfigured || !workspaceId) {
      return () => {};
    }

    const channel = supabase
      .channel(`workspace-materials-${workspaceId}-${Date.now()}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'materials',
          filter: `workspace_id=eq.${workspaceId}`
        },
        payload => {
          if (payload.eventType === 'DELETE') {
            if (onDelete && payload.old?.id) {
              onDelete(payload.old.id);
            }
          } else if (payload.new) {
            onInsertOrUpdate(materialService.mapDbMaterialToUi(payload.new as DbMaterial));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },

  /**
   * Map DbMaterial (database record) to UI Material model.
   */
  mapDbMaterialToUi(db: DbMaterial): Material {
    const totalGrams = typeof db.total_weight_grams === 'number' ? db.total_weight_grams : 1000;
    const remainingGrams = typeof db.remaining_weight_grams === 'number' ? db.remaining_weight_grams : totalGrams;
    const costPerKg = typeof db.cost_per_kg === 'number' ? db.cost_per_kg : 25.00;
    const typeStr = db.material_type || 'PLA';
    const colorStr = db.colour || 'Default';

    // Derive friendly color hex for UI
    let colorHex = '#64748b';
    const lowerCol = colorStr.toLowerCase();
    if (lowerCol.includes('black') || lowerCol.includes('onyx') || lowerCol.includes('dark')) colorHex = '#1e293b';
    else if (lowerCol.includes('white')) colorHex = '#f8fafc';
    else if (lowerCol.includes('red')) colorHex = '#ef4444';
    else if (lowerCol.includes('blue') || lowerCol.includes('teal')) colorHex = '#0ea5e9';
    else if (lowerCol.includes('green')) colorHex = '#10b981';
    else if (lowerCol.includes('yellow') || lowerCol.includes('gold')) colorHex = '#f59e0b';
    else if (lowerCol.includes('orange')) colorHex = '#f97316';
    else if (lowerCol.includes('purple')) colorHex = '#a855f7';
    else if (lowerCol.includes('grey') || lowerCol.includes('gray') || lowerCol.includes('silver')) colorHex = '#94a3b8';

    const stockRatio = totalGrams > 0 ? remainingGrams / totalGrams : 0;
    const status = stockRatio <= 0.15 ? 'critical' : stockRatio <= 0.35 ? 'low_stock' : 'optimal';

    return {
      id: db.id,
      workspaceId: db.workspace_id,
      name: db.name || 'Unnamed Spool',
      manufacturer: db.manufacturer || 'Generic',
      type: typeStr,
      color: colorStr,
      colorHex,
      totalWeightGrams: totalGrams,
      remainingWeightGrams: remainingGrams,
      costPerKg,
      // Backward-compatible UI fields
      costPerKgAud: costPerKg,
      stockKg: Number((remainingGrams / 1000).toFixed(2)),
      initialStockKg: Number((totalGrams / 1000).toFixed(2)),
      supplier: db.manufacturer || 'Direct Supply',
      sku: `MAT-${typeStr.toUpperCase()}-${db.id.substring(0, 4).toUpperCase()}`,
      storageLocation: 'Primary Dry Storage',
      densityGPerCm3: typeStr === 'PETG' ? 1.27 : typeStr.includes('CF') ? 1.20 : 1.24,
      recommendedNozzleTemp: typeStr === 'PETG' ? '230-250°C' : typeStr.includes('CF') ? '260-290°C' : '205-225°C',
      recommendedBedTemp: typeStr === 'PETG' ? '70-80°C' : typeStr.includes('CF') ? '80-100°C' : '55-65°C',
      assignedPrintersCount: 0,
      status,
      createdAt: db.created_at,
      updatedAt: db.updated_at
    };
  },

  /**
   * Map UI Material to database payload.
   */
  mapUiMaterialToDb(workspaceId: string, mat: Partial<Material>): Partial<DbMaterial> {
    return {
      workspace_id: workspaceId,
      name: mat.name,
      manufacturer: mat.manufacturer,
      material_type: mat.type,
      colour: mat.color,
      total_weight_grams: mat.totalWeightGrams ?? (mat.initialStockKg ? mat.initialStockKg * 1000 : 1000),
      remaining_weight_grams: mat.remainingWeightGrams ?? (mat.stockKg ? mat.stockKg * 1000 : 1000),
      cost_per_kg: mat.costPerKg ?? mat.costPerKgAud ?? 25.00
    };
  }
};
