const express = require("express");
const { PrismaClient } = require("@prisma/client");
const Nodecache = require("node-cache");

const cache = new Nodecache();
const router = express.Router();
const prisma = new PrismaClient();

router.get("/",async(req,res)=>{
    try{
        const cachedData = cache.get("revenue");
        if(cachedData){
            return res.status(200).json(cachedData);
        }

        const orders = await prisma.order.findMany();

        const totalrevenue = orders.reduce((acc,order)=>{
            return acc + order.total;
        },0)
        cache.set("revenue", {totalrevenue}, 60);
        return res.status(200).json({totalrevenue});

    }catch(err){
        return res.status(500).json({message: "Internal server error"});
    }

})

router.get("/best-selling",async(req,res)=>{
    try{
        
        const cachedData = cache.get("best-selling");
        if(cachedData){
            return res.status(200).json(cachedData);
        }

        const orders = await prisma.order.findMany({});

        const bestSel = orders.reduce((acc,order)=>{
            if(!acc[order.productId]){
                acc[order.productId] = 0;
            }
            acc[order.productId] += order.quantity;
            return acc;
        },{})

        const ranked = Object.entries(bestSel)
            .map(([productId, totalQuantity]) => ({ productId: Number(productId), totalQuantity }))
            .sort((a, b) => b.totalQuantity - a.totalQuantity);

            cache.set("best-selling", ranked, 60);
            return res.status(200).json(ranked);



    }catch(err){
        return res.status(500).json({message: "Internal server error"});
    }
})

router.get("/profit-margin",async(req,res)=>{
    try{

        const cachedData = cache.get("profit-margin");
        if(cachedData){
            return res.status(200).json(cachedData);
        }

        const fetchData = await prisma.product.findMany();

        const profitMargin = fetchData.map(u=>{
            const profit = u.price - u.cost;
            const marginPercent = ( profit / u.price) * 100
            return { ...u, marginPercent };
        })

        const ranked = profitMargin.sort((a, b) => b.marginPercent - a.marginPercent);
        cache.set("profit-margin", ranked, 60);
        return res.status(200).json(ranked);
    }catch(err){
        return res.status(500).json({message: "Internal server error"});
    }
})

module.exports = router;