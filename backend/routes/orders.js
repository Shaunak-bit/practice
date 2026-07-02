const express = require("express");
const {PrismaClient} = require("@prisma/client");
const { z } = require("zod");

const router = express.Router();
const prisma = new PrismaClient();

const customerIdSchema = z.object({
  customerId: z.number().int().positive()
});


const orderschema = z.object({
    customerId:z.number().int().positive("CustomerId must be a positive integer"),
    productId:z.number().int().positive("ProductId must be a positive integer"),
    quantity:z.number().int().positive("Quantity must be a positive integer")
})

router.post("/",async(req,res) => {
    try{
        const {customerId,productId,quantity} = req.body;

        const validatedData = orderschema.safeParse({customerId,productId,quantity});
        if(!validatedData.success){
            return res.status(400).json({message: validatedData.error.errors.map(err => err.message).join(", ")});
        }


       const existCustomer = await prisma.customer.findUnique({
        where: { id: Number(customerId) }
        });

        const existProduct = await prisma.product.findUnique({
        where: { id: Number(productId) }
        });

        if (!existCustomer || !existProduct) {
        return res.status(404).json({ message: "Customer or Product not found" });
        }

        if(existProduct.stock < quantity){
            return res.status(400).json({message: "Insufficient stock"});
        }


        const result = await prisma.$transaction(async (tx) => {
        let total = existProduct.price * quantity;

        if (quantity > 5) {
            const discount = total * 0.1;
            total = total - discount;
        }

        await tx.product.update({
            where: { id: Number(productId) },
            data: { stock: existProduct.stock - quantity }
        });

        const order = await tx.order.create({
            data: {
            customerId: validatedData.data.customerId,
            productId: validatedData.data.productId,
            quantity: validatedData.data.quantity,
            total: total
            }
        });

        return order;
        });

        return res.status(201).json(result);

    }catch(err){
        return res.status(500).json({message: "Internal server error"});
    }
})

router.get("/",async(req,res) => {
    try{
        const fetch = await prisma.order.findMany({
            include:{
                customer:true,
                product:true
            }
        });
        return res.status(200).json(fetch);

    }catch(err){
        return res.status(500).json({message: "Internal server error"});
    }
})

router.get("/:customerId",async(req,res)=>{
 try{
    const{customerId} = req.params;

    const validatedData = customerIdSchema.safeParse({ customerId: Number(customerId) });
    if(!validatedData.success){
        return res.status(400).json({message: validatedData.error.errors.map(err => err.message).join(", ")});
    }


    const fetchOrder = await prisma.order.findMany({
        where:{
            customerId:validatedData.data.customerId
        },
        include:{
            customer:true,
            product:true
        }
    })
    return res.status(200).json(fetchOrder);

 }catch(err){
    return res.status(500).json({message: "Internal server error"});
 }
})

module.exports = router;