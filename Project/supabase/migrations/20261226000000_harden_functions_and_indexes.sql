-- Revoke direct RPC execution of internal SECURITY DEFINER trigger functions
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.recalculate_goal_saved_amount() FROM PUBLIC, anon, authenticated;

-- Add covering index for expenses.category_id foreign key
CREATE INDEX IF NOT EXISTS idx_expenses_category_id ON public.expenses(category_id);
