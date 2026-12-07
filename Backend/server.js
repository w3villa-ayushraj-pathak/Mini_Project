require("dotenv").config();

const app = require("./src/app");
const connectDb = require("./src/config/db");
const expiredPlan = require("./src/jobs/expiredPlan.job");

const handler = async (req, res) => {
  await connectDb();
  return app(req, res);
};

module.exports = handler;

if (require.main === module) {
  connectDb()
    .then(() => {
      const port = process.env.PORT || 3000;
      app.listen(port, () => {
        console.log(`Server is listening on port ${port}`);
      });
      expiredPlan();
    })
    .catch((error) => {
      console.error("Failed to start server:", error);
      process.exitCode = 1;
    });
}