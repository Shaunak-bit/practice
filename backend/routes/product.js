const express = require("express");
const { PrismaClient } = require("@prisma/client");
const { z } = require("zod");


const prisma = new PrismaClient();
const router = express.Router();

const productSchema = z.object({
    name: z.string().min(1, "Name is required"),
    price: z.number().positive("Price must be a positive number"),
    stock: z.number().int().nonnegative("Stock must be a non-negative integer").optional()
})

router.post("/",async(req, res) => {
    try{
        const {name,price,stock} = req.body;
        
        const validatedData = productSchema.safeParse({name,price,stock});
        if(!validatedData.success){
            return res.status(400).json({message: validatedData.error.errors.map(err => err.message).join(", ")});
        }

        const existProduct = await prisma.product.findFirst({
            where:{
                name:validatedData.data.name,
                price:validatedData.data.price
            }
        })

        if(existProduct){
            return res.status(400).json({message: "Product already exists"});
        }
        const createProduct = await prisma.product.create({
            data:{
                name:validatedData.data.name,
                price:validatedData.data.price,
                stock:validatedData.data.stock || 0
            }
        })
        return res.status(201).json(createProduct);
    }catch(err){
        return res.status(500).json({message: "Internal server error"});
    }
})

router.get("/",async(req,res)=>{
    try{
        const {page:pageParam,limit:limitParam,search} = req.query;
        const page = Number(pageParam) || 1;
        const limit = Number(limitParam) || 10;
        const skip = (page - 1) * limit;
        
        let where = {};

        if (search){
            where = {name: {contains: search, mode: "insensitive"}};
        }

        const find = await prisma.product.findMany({
            where:where,
            skip:skip,
            take:limit
        })
        return res.status(200).json(find);
    }catch(err){
        return res.status(500).json({message: "Internal server error"});
    }
})

router.get("/:id",async(req, res) => {
    try{
        const {id} = req.params;


        const fetch = await prisma.product.findUnique({
            where:{
                id:Number(id)
            }
        })
        if(!fetch){
            return res.status(404).json({message: "Product not found"});
        }
        return res.status(200).json(fetch);

    }catch(err){
        return res.status(500).json({message: "Internal server error"});
    }

})

router.put("/:id",async(req, res) => {
    try{
        const {id} = req.params;
        const {name,price,stock} = req.body;
        const mrp = Number(price);

       const validatedData = productSchema.safeParse({name,price:mrp,stock});
        if(!validatedData.success){
            return res.status(400).json({message: validatedData.error.errors.map(err => err.message).join(", ")});
        }

        const findProduct = await prisma.product.findUnique({
            where:{
                id:Number(id)
            }
        })
        if(!findProduct){
            return res.status(404).json({message: "Product not found"});
        }

        const updateProduct = await prisma.product.update({
            where:{
                id:Number(id)
            },
            data:{
                name:validatedData.data.name,
                price:validatedData.data.price,
                stock:validatedData.data.stock || 0
            }
        })
        return res.status(200).json(updateProduct);
    }catch(err){
        return res.status(500).json({message: "Internal server error"});
    }

})

router.delete("/:id",async(req, res) => {
    try{
        const {id} = req.params;
        if(!id){
            return res.status(400).json({message: "Id is required"});
        }
        
        const findProduct = await prisma.product.findUnique({
            where:{
                id:Number(id)
            }
        })

        if(!findProduct){
            return res.status(404).json({message: "Product not found"});
        }
        const deleteProduct = await prisma.product.delete({
            where:{
                id:Number(id)
            }
        })
        return res.status(200).json({message: "Product deleted successfully"});

    }catch(err){
        return res.status(500).json({message: "Internal server error"});
    }
})



module.exports = router;
