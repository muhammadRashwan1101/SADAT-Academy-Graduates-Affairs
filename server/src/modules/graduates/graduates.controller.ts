import { Request, Response, NextFunction } from 'express';
import { GraduatesService } from './graduates.service';
import { z } from 'zod';

const graduatesService = new GraduatesService();

export const updateContactSchema = z.object({
  body: z.object({
    phone: z.string().min(8, 'رقم الهاتف مطلوب وصحيح'),
    address: z.string().min(5, 'العنوان مطلوب'),
  }),
});

export class GraduatesController {
  async getMyProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const data = await graduatesService.getProfileByUserId(userId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async getGraduateById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const data = await graduatesService.getGraduateDetailsForAdmin(id);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async search(req: Request, res: Response, next: NextFunction) {
    try {
      const { q, faculty, year, round, page, limit } = req.query;
      const result = await graduatesService.searchGraduates({
        searchTerm: q as string,
        faculty: faculty as string,
        graduationYear: year ? parseInt(year as string, 10) : undefined,
        round: round as string,
        page: page ? parseInt(page as string, 10) : 1,
        limit: limit ? parseInt(limit as string, 10) : 15,
      });
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async updateContact(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { phone, address } = req.body;
      const graduate = await graduatesService.updateContactInfo(
        id,
        req.user!.userId,
        req.user!.role,
        phone,
        address
      );
      res.json({
        success: true,
        message: 'تم تحديث بيانات الاتصال بنجاح',
        data: graduate,
      });
    } catch (err) {
      next(err);
    }
  }
}

