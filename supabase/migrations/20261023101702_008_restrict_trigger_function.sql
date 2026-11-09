/*
# Restrict handle_new_user function execution

1. Security Fix
- The `handle_new_user()` SECURITY DEFINER function was callable by anon and authenticated
  roles via the REST API (/rest/v1/rpc/handle_new_user). This function is only meant to run
  via the database trigger on auth.users INSERT, not as a public RPC.
- Revoke EXECUTE from PUBLIC, anon, and authenticated so it cannot be called directly.
  The trigger still works because triggers execute with the function's privileges.
*/

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM authenticated;
