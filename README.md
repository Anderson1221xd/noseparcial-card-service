# Pig Bank - Card & Transaction Service

## Descripción

Este microservicio gestiona las tarjetas bancarias y las transacciones de los usuarios dentro de la plataforma.

Se encarga de procesar solicitudes de creación de tarjetas, realizar compras, registrar transacciones y generar reportes de actividad.

## Funcionalidades

* Creación de tarjetas débito y crédito
* Activación de tarjetas
* Procesamiento de compras
* Registro de transacciones
* Pago de saldo de tarjetas de crédito
* Generación de reportes de transacciones

## Endpoints

POST /card/activate
Activa una tarjeta después de cumplir condiciones.

POST /transactions/purchase
Realiza una compra con una tarjeta.

POST /transactions/save/{card_id}
Permite agregar saldo a una tarjeta débito.

POST /card/paid/{card_id}
Permite pagar el saldo usado de una tarjeta de crédito.

GET /card/{card_id}
Obtiene un reporte de transacciones del usuario.

## Procesamiento asíncrono

Cuando un usuario se registra se envía un evento a una cola SQS para crear automáticamente tarjetas.

Cola utilizada:

create-request-card-sqs

Un worker Lambda procesa la solicitud y genera:

* Tarjeta débito
* Tarjeta crédito

## Servicios AWS utilizados

* AWS Lambda
* Amazon DynamoDB
* Amazon SQS
* Amazon S3
* Amazon API Gateway

## Estructura del proyecto

card-service
│
├── create-request-card.js
├── card-approval-worker.js
├── card-activate.js
├── purchase.js
├── card-transaction-save.js
├── card-paid-credit-card.js
└── get-report.js

## Base de datos

Tablas utilizadas:

card-table
transaction-table
card-table-error

## Arquitectura

API Gateway → Lambda → DynamoDB
↓
SQS → Worker Lambda

## Tecnologías

* Node.js
* AWS SDK v3
* Terraform
