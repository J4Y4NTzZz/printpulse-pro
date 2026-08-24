import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Workspace, WorkspaceMember } from '../types';

export const workspaceService = {
  /**
   * Fetch all workspaces the authenticated user belongs to.
   */
  async getUserWorkspaces(userId?: string): Promise<Workspace[]> {
    if (!isSupabaseConfigured) {
      return [];
    }

    try {
      // 1. Try querying workspaces directly (RLS filters to user's workspaces)
      const { data: directWorkspaces, error: directError } = await supabase
        .from('workspaces')
        .select('*')
        .order('created_at', { ascending: true });

      if (!directError && directWorkspaces && directWorkspaces.length > 0) {
        return directWorkspaces.map((w: any) => ({
          id: w.id,
          name: w.name,
          created_at: w.created_at,
          updated_at: w.updated_at,
          owner_id: w.owner_id || w.created_by
        }));
      }

      // 2. If direct query returned empty or error, try through workspace_members
      if (userId) {
        const { data: memberWorkspaces, error: memberError } = await supabase
          .from('workspace_members')
          .select(`
            role,
            workspaces (
              id,
              name,
              created_at,
              updated_at,
              owner_id
            )
          `)
          .eq('user_id', userId);

        if (!memberError && memberWorkspaces && memberWorkspaces.length > 0) {
          const list: Workspace[] = [];
          for (const item of memberWorkspaces) {
            const ws = item.workspaces as any;
            if (ws && ws.id) {
              list.push({
                id: ws.id,
                name: ws.name,
                created_at: ws.created_at,
                updated_at: ws.updated_at,
                owner_id: ws.owner_id,
                role: item.role
              });
            }
          }
          if (list.length > 0) return list;
        }
      }

      return directWorkspaces ? directWorkspaces.map((w: any) => ({
        id: w.id,
        name: w.name,
        created_at: w.created_at,
        updated_at: w.updated_at
      })) : [];
    } catch (err) {
      console.warn('Error in getUserWorkspaces:', err);
      return [];
    }
  },

  /**
   * Create a new workspace via Supabase RPC.
   */
  async createWorkspace(name: string): Promise<Workspace | null> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase is not configured');
    }

    const trimmedName = name.trim();
    if (!trimmedName) {
      throw new Error('Workspace name cannot be empty');
    }

    try {
      // Call Supabase RPC as specified in requirements
      const { data, error } = await supabase.rpc('create_workspace', {
        workspace_name: trimmedName
      });

      if (error) {
        console.error('Error invoking create_workspace RPC:', error);
        throw error;
      }

      // If the RPC returned the workspace object directly
      if (data && typeof data === 'object' && data.id) {
        return {
          id: data.id,
          name: data.name || trimmedName,
          created_at: data.created_at,
          updated_at: data.updated_at
        };
      }

      // If the RPC returned an ID string / UUID
      if (data && typeof data === 'string') {
        const { data: fetchedWs } = await supabase
          .from('workspaces')
          .select('*')
          .eq('id', data)
          .maybeSingle();

        if (fetchedWs) {
          return {
            id: fetchedWs.id,
            name: fetchedWs.name,
            created_at: fetchedWs.created_at,
            updated_at: fetchedWs.updated_at
          };
        }

        return {
          id: data,
          name: trimmedName
        };
      }

      // If RPC succeeded without returning specific ID, fetch latest workspace
      const { data: latestWs } = await supabase
        .from('workspaces')
        .select('*')
        .eq('name', trimmedName)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (latestWs) {
        return {
          id: latestWs.id,
          name: latestWs.name,
          created_at: latestWs.created_at,
          updated_at: latestWs.updated_at
        };
      }

      // Fallback
      return {
        id: `ws-${Date.now()}`,
        name: trimmedName
      };
    } catch (err: any) {
      console.error('Failed to create workspace:', err);
      throw new Error(err.message || 'Unable to create your workspace. Please try again.');
    }
  },

  /**
   * Fetch members of a specific workspace.
   */
  async getWorkspaceMembers(workspaceId: string): Promise<WorkspaceMember[]> {
    if (!isSupabaseConfigured || !workspaceId) {
      return [];
    }

    try {
      const { data, error } = await supabase
        .from('workspace_members')
        .select('*')
        .eq('workspace_id', workspaceId);

      if (error) {
        console.warn('Error fetching workspace members:', error);
        return [];
      }

      return (data || []).map((m: any) => ({
        id: m.id,
        workspace_id: m.workspace_id,
        user_id: m.user_id,
        role: m.role || 'Member',
        created_at: m.created_at
      }));
    } catch (err) {
      console.warn('Error in getWorkspaceMembers:', err);
      return [];
    }
  }
};
