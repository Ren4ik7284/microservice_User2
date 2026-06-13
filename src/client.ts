import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import * as path from "path";

const PROTO_PATH = path.join(__dirname, "../user.proto");

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
});
const proto = grpc.loadPackageDefinition(packageDefinition) as any;

const client = new proto.user.UserService(
  "localhost:50051",
  grpc.credentials.createInsecure()
);

function runTests() {
  const uniqueId = Date.now();
  const username = `testuser_${uniqueId}`;
  const email = `test_${uniqueId}@example.com`;

  console.log("1. Creating user...");
  client.createUser(
    {
      username,
      email,
      password: "password123",
      full_name: "Test User",
    },
    (err: any, response: any) => {
      if (err) {
        console.error("CreateUser failed:", err);
      } else {
        console.log("CreateUser response:", response);
        const userId = response.id;

        // Try creating the same user again to test duplicate handling
        console.log("\n2. Creating duplicate user...");
        client.createUser(
          {
            username,
            email,
            password: "password123",
            full_name: "Test User",
          },
          (err2: any, response2: any) => {
            console.log("CreateUser duplicate response (should fail/error):", response2, "Error:", err2);

            // Test GetUser
            console.log(`\n3. Getting user with id ${userId}...`);
            client.getUser({ id: userId }, (err3: any, response3: any) => {
              if (err3) console.error("GetUser failed:", err3);
              else console.log("GetUser response:", response3);

              // Test GetUser non-existent
              console.log("\n4. Getting non-existent user...");
              client.getUser({ id: 99999 }, (err4: any, response4: any) => {
                console.log("GetUser non-existent response (should fail/error):", response4, "Error:", err4);

                // Test ListUsers
                console.log("\n5. Listing users...");
                client.listUsers({ page: 1, page_size: 2 }, (err5: any, response5: any) => {
                  if (err5) console.error("ListUsers failed:", err5);
                  else {
                    console.log("ListUsers response (total):", response5.total);
                    console.log("ListUsers response (users length):", response5.users.length);
                  }

                  // Test Authenticate
                  console.log("\n6. Authenticating user (correct)...");
                  client.authenticate(
                    { email, password: "password123" },
                    (err6: any, response6: any) => {
                      if (err6) console.error("Authenticate failed:", err6);
                      else console.log("Authenticate response (correct):", response6);

                      console.log("\n7. Authenticating user (wrong password)...");
                      client.authenticate(
                        { email, password: "wrongpassword" },
                        (err7: any, response7: any) => {
                          if (err7) console.error("Authenticate failed:", err7);
                          else console.log("Authenticate response (wrong password):", response7);
                        }
                      );
                    }
                  );
                });
              });
            });
          }
        );
      }
    }
  );
}

runTests();
