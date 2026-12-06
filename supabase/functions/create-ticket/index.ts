// import "@supabase/functions-js/edge-runtime.d.ts";
// import { withSupabase } from "@supabase/server";

// export default {
//   fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
//     // Allow browser preflight requests
//     if (req.method === "OPTIONS") {
//       return new Response("ok", {
//         headers: {
//           "Access-Control-Allow-Origin": "*",
//           "Access-Control-Allow-Headers":
//             "authorization, x-client-info, apikey, content-type",
//           "Access-Control-Allow-Methods": "POST, OPTIONS",
//         },
//       });
//     }

//     const corsHeaders = {
//       "Access-Control-Allow-Origin": "*",
//       "Content-Type": "application/json",
//     };

//     try {
//       if (req.method !== "POST") {
//         return new Response(JSON.stringify({ error: "Method not allowed" }), {
//           status: 405,
//           headers: corsHeaders,
//         });
//       }

//       const { organization_id, subject, description, priority } =
//         await req.json();

//       // Validate input
//       if (
//         typeof organization_id !== "string" ||
//         typeof subject !== "string" ||
//         typeof description !== "string"
//       ) {
//         return new Response(JSON.stringify({ error: "Invalid request data" }), {
//           status: 400,
//           headers: corsHeaders,
//         });
//       }

//       const cleanSubject = subject.trim();
//       const cleanDescription = description.trim();

//       if (!cleanSubject || !cleanDescription) {
//         return new Response(
//           JSON.stringify({
//             error: "Subject and description are required",
//           }),
//           { status: 400, headers: corsHeaders },
//         );
//       }

//       if (cleanSubject.length > 200 || cleanDescription.length > 10000) {
//         return new Response(
//           JSON.stringify({ error: "Input exceeds allowed length" }),
//           { status: 400, headers: corsHeaders },
//         );
//       }

//       const allowedPriorities = ["low", "normal", "high", "urgent"];

//       const ticketPriority =
//         typeof priority === "string" && allowedPriorities.includes(priority)
//           ? priority
//           : "normal";

//       // Get authenticated user from the verified context
//       const {
//         data: { user },
//         error: userError,
//       } = await ctx.supabase.auth.getUser();

//       if (userError || !user) {
//         return new Response(JSON.stringify({ error: "Unauthorized" }), {
//           status: 401,
//           headers: corsHeaders,
//         });
//       }

//       // Verify organization membership
//       const { data: membership, error: membershipError } = await ctx.supabase
//         .from("organization_members")
//         .select("id")
//         .eq("organization_id", organization_id)
//         .eq("user_id", user.id)
//         .maybeSingle();

//       if (membershipError || !membership) {
//         return new Response(
//           JSON.stringify({
//             error: "You are not a member of this organization",
//           }),
//           { status: 403, headers: corsHeaders },
//         );
//       }

//       // Diagnostic: verify authenticated database identity and membership
//       const { data: authCheck, error: authCheckError } = await ctx.supabase.rpc(
//         "is_org_member",
//         {
//           p_organization_id: organization_id,
//         },
//       );

//       console.log("Authenticated user:", user.id);
//       console.log("Membership check:", authCheck);
//       console.log("Membership error:", authCheckError);

//       const { data: roleCheck, error: roleError } = await ctx.supabase.rpc(
//         "get_user_org_role",
//         {
//           p_organization_id: organization_id,
//         },
//       );

//       console.log("Role check:", roleCheck);
//       console.log("Role error:", roleError);

//       console.log(
//         "INSERT VALUES:",
//         JSON.stringify({
//           organization_id,
//           customer_id: user.id,
//           assigned_agent_id: null,
//           subject: cleanSubject,
//           description: cleanDescription,
//           priority: ticketPriority,
//           status: "open",
//         }),
//       );

//       const { data: policyCheck, error: policyCheckError } =
//         await ctx.supabase.rpc("debug_ticket_insert_check", {
//           p_organization_id: organization_id,
//           p_customer_id: user.id,
//         });

//       console.log("POLICY CHECK:", policyCheck);
//       console.log("POLICY CHECK ERROR:", policyCheckError);

//       // Create ticket using the authenticated user's RLS permissions
//       const { data: ticket, error: ticketError } = await ctx.supabase
//         .from("tickets")
//         .insert({
//           organization_id,
//           customer_id: user.id,
//           subject: cleanSubject,
//           description: cleanDescription,
//           priority: ticketPriority,
//           status: "open",
//           assigned_agent_id: null,
//         })
//         .select()
//         .single();

//       if (ticketError) {
//         console.error("Ticket creation failed:", ticketError);

//         return new Response(
//           JSON.stringify({ error: "Unable to create ticket" }),
//           { status: 400, headers: corsHeaders },
//         );
//       }

//       return new Response(
//         JSON.stringify({
//           message: "Ticket created successfully",
//           ticket,
//         }),
//         { status: 201, headers: corsHeaders },
//       );
//     } catch (error) {
//       console.error("Unexpected error:", error);

//       return new Response(JSON.stringify({ error: "Internal server error" }), {
//         status: 500,
//         headers: corsHeaders,
//       });
//     }
//   }),
// };

import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    // Handle browser preflight requests
    if (req.method === "OPTIONS") {
      return new Response("ok", {
        headers: corsHeaders,
      });
    }

    try {
      // Allow POST requests only
      if (req.method !== "POST") {
        return new Response(JSON.stringify({ error: "Method not allowed" }), {
          status: 405,
          headers: corsHeaders,
        });
      }

      // Parse request body
      const { organization_id, subject, description, priority } =
        await req.json();

      // Validate input types
      if (
        typeof organization_id !== "string" ||
        typeof subject !== "string" ||
        typeof description !== "string"
      ) {
        return new Response(JSON.stringify({ error: "Invalid request data" }), {
          status: 400,
          headers: corsHeaders,
        });
      }

      const cleanSubject = subject.trim();
      const cleanDescription = description.trim();

      // Validate required fields
      if (!cleanSubject || !cleanDescription) {
        return new Response(
          JSON.stringify({
            error: "Subject and description are required",
          }),
          {
            status: 400,
            headers: corsHeaders,
          },
        );
      }

      // Validate input lengths
      if (cleanSubject.length > 200 || cleanDescription.length > 10000) {
        return new Response(
          JSON.stringify({
            error: "Input exceeds allowed length",
          }),
          {
            status: 400,
            headers: corsHeaders,
          },
        );
      }

      // Validate priority
      const allowedPriorities = ["low", "normal", "high", "urgent"];

      const ticketPriority =
        typeof priority === "string" && allowedPriorities.includes(priority)
          ? priority
          : "normal";

      // Get authenticated user
      const {
        data: { user },
        error: userError,
      } = await ctx.supabase.auth.getUser();

      if (userError || !user) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: corsHeaders,
        });
      }

      // Verify organization membership
      const { data: membership, error: membershipError } = await ctx.supabase
        .from("organization_members")
        .select("id")
        .eq("organization_id", organization_id)
        .eq("user_id", user.id)
        .maybeSingle();

      if (membershipError || !membership) {
        return new Response(
          JSON.stringify({
            error: "You are not a member of this organization",
          }),
          {
            status: 403,
            headers: corsHeaders,
          },
        );
      }

      // Create ticket using authenticated user's RLS permissions
      const { data: ticket, error: ticketError } = await ctx.supabase
        .from("tickets")
        .insert({
          organization_id,
          customer_id: user.id,
          subject: cleanSubject,
          description: cleanDescription,
          priority: ticketPriority,
          status: "open",
          assigned_agent_id: null,
        })
        .select()
        .single();

      if (ticketError) {
        console.error("Ticket creation failed:", ticketError);

        return new Response(
          JSON.stringify({
            error: "Unable to create ticket",
          }),
          {
            status: 400,
            headers: corsHeaders,
          },
        );
      }

      // Return created ticket
      return new Response(
        JSON.stringify({
          message: "Ticket created successfully",
          ticket,
        }),
        {
          status: 201,
          headers: corsHeaders,
        },
      );
    } catch (error) {
      console.error("Unexpected error:", error);

      return new Response(
        JSON.stringify({
          error: "Internal server error",
        }),
        {
          status: 500,
          headers: corsHeaders,
        },
      );
    }
  }),
};
