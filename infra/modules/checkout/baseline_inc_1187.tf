# Historical Snapshot at INC-1187 Resolution (5 months ago)

resource "aws_lambda_function" "checkout_api" {
  function_name                  = "checkout-api"
  runtime                        = "python3.12"
  memory_size                    = 512
  timeout                        = 10
  reserved_concurrent_executions = 50
}

resource "aws_db_instance" "main" {
  identifier     = "checkout-main-db"
  engine         = "postgres"
  instance_class = "db.t3.medium"
}
